// Pixel Agents 트레이 프로그램. 서버(node dist/cli.js)를 창 없이 켜고 끈다.
// Windows에 들어 있는 컴파일러로 만들기 때문에 C# 5 문법만 쓴다. 빌드: npm run tray
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Management;
using System.Net;
using System.Net.Sockets;
using System.Security.Cryptography;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Pixel Agents")]
[assembly: AssemblyProduct("Pixel Agents 한국어판")]
[assembly: AssemblyVersion("1.0.0.0")]

static class Program
{
    const string InstanceName = "PixelAgentsKoTray";

    [STAThread]
    static void Main(string[] args)
    {
        bool background = Array.IndexOf(args, "--background") >= 0;
        // 업데이트로 다시 켜질 때는 앞의 프로그램이 끝나기를 기다린다.
        int wait = Array.IndexOf(args, "--updated") >= 0 ? 15000 : 0;
        using (Mutex mutex = new Mutex(false, InstanceName))
        using (EventWaitHandle open = new EventWaitHandle(false, EventResetMode.AutoReset, InstanceName + "Open"))
        {
            bool first;
            try { first = mutex.WaitOne(wait); }
            catch (AbandonedMutexException) { first = true; }
            if (!first)
            {
                // 이미 켜져 있으면 그쪽에서 사무실을 연다.
                if (!background) open.Set();
                return;
            }
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            using (TrayApp app = new TrayApp(open, !background)) Application.Run(app);
            mutex.ReleaseMutex();
        }
    }
}

/// <summary>서버 프로세스 하나. 이벤트는 다른 스레드에서 올 수 있다.</summary>
class OfficeServer
{
    // 주소가 같아야 브라우저에 저장된 화면 설정이 유지된다. 이미 쓰는 중이면 빈 포트로 켠다.
    const int PreferredPort = 4780;
    const int StopTimeoutMs = 15000;

    readonly string root;
    readonly string logFile;
    readonly object gate = new object();
    Process process;
    StreamWriter log;

    public string Url { get; private set; }
    public event Action<OfficeServer> Ready;
    public event Action<OfficeServer> Exited;

    public OfficeServer(string root, string logFile)
    {
        this.root = root;
        this.logFile = logFile;
    }

    public void Start(string folder)
    {
        string arguments = "-r \"" + Path.Combine(root, "tray", "shutdown-with-tray.cjs") + "\" \""
            + Path.Combine(root, "dist", "cli.js") + "\"";
        if (IsFree(PreferredPort)) arguments += " --port " + PreferredPort;

        ProcessStartInfo info = new ProcessStartInfo("node", arguments);
        info.WorkingDirectory = folder;
        info.UseShellExecute = false;
        info.CreateNoWindow = true;
        info.RedirectStandardInput = true;
        info.RedirectStandardOutput = true;
        info.RedirectStandardError = true;
        info.StandardOutputEncoding = Encoding.UTF8;
        info.StandardErrorEncoding = Encoding.UTF8;

        FileStream stream = new FileStream(logFile, FileMode.Create, FileAccess.Write, FileShare.ReadWrite | FileShare.Delete);
        log = new StreamWriter(stream, new UTF8Encoding(true));
        log.AutoFlush = true;

        process = new Process();
        process.StartInfo = info;
        process.EnableRaisingEvents = true;
        process.OutputDataReceived += OnLine;
        process.ErrorDataReceived += OnLine;
        process.Exited += OnExited;
        try { process.Start(); }
        catch { log.Dispose(); throw; }
        process.BeginOutputReadLine();
        process.BeginErrorReadLine();
    }

    /// <summary>정리할 시간을 주고 끝낸다. 끝날 때까지 기다린다.</summary>
    public void Stop()
    {
        try { process.StandardInput.Close(); }
        catch (Exception) { }
        try
        {
            if (process.WaitForExit(StopTimeoutMs)) return;
            ProcessStartInfo kill = new ProcessStartInfo("taskkill", "/T /F /PID " + process.Id);
            kill.UseShellExecute = false;
            kill.CreateNoWindow = true;
            using (Process killer = Process.Start(kill)) killer.WaitForExit(5000);
        }
        catch (Exception) { }
    }

    /// <summary>사무실에서 켠 에이전트나 셸이 있는지. 알 수 없으면 있다고 본다.</summary>
    public bool HasWork()
    {
        try
        {
            using (ManagementObjectSearcher search = new ManagementObjectSearcher(
                "SELECT Name FROM Win32_Process WHERE ParentProcessId = " + process.Id))
            using (ManagementObjectCollection children = search.Get())
            {
                foreach (ManagementBaseObject child in children)
                    if (!string.Equals(child["Name"] as string, "conhost.exe", StringComparison.OrdinalIgnoreCase)) return true;
            }
            return false;
        }
        catch (Exception) { return true; }
    }

    void OnLine(object sender, DataReceivedEventArgs e)
    {
        if (e.Data == null) return;
        Match match = Regex.Match(e.Data, @"server running at (http://\S+)");
        lock (gate)
        {
            // 주소의 token은 이 PC를 조작할 수 있는 열쇠라 로그에 남기지 않는다.
            try { log.WriteLine(Regex.Replace(e.Data, @"token=[^\s&]+", "token=***")); }
            catch (ObjectDisposedException) { }
            catch (IOException) { }
        }
        if (!match.Success) return;
        Url = match.Groups[1].Value;
        if (Ready != null) Ready(this);
    }

    void OnExited(object sender, EventArgs e)
    {
        if (Exited != null) Exited(this);
        // 꺼진 원인은 마지막 줄에 있으니 남은 출력까지 받은 뒤 로그를 닫는다.
        process.WaitForExit();
        lock (gate) log.Dispose();
    }

    static bool IsFree(int port)
    {
        try
        {
            TcpListener listener = new TcpListener(IPAddress.Loopback, port);
            listener.ExclusiveAddressUse = true;
            listener.Start();
            listener.Stop();
            return true;
        }
        catch (SocketException) { return false; }
    }
}

class TrayApp : ApplicationContext
{
    const string Title = "Pixel Agents";
    const string RunKey = @"Software\Microsoft\Windows\CurrentVersion\Run";
    const string RunName = "PixelAgentsKo";
    const int UpdateCheckMs = 2 * 60 * 1000;
    // tray/update.mjs --check의 종료 코드
    const int UpdateReady = 10;
    const int UpdateDirty = 11;
    const int UpdateOffline = 12;

    static readonly string Root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
    static readonly string DataDir = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".pixel-agents", "tray");
    /// <summary>비서와 팀원의 접속 키가 있는 폴더(OfficeKeys)</summary>
    static readonly string KeyDir = Path.GetDirectoryName(DataDir);
    static readonly string LogFile = Path.Combine(DataDir, "server.log");
    static readonly string UpdateLogFile = Path.Combine(DataDir, "update.log");
    /// <summary>빌드 중인 tray/update.mjs의 프로세스 번호</summary>
    static readonly string UpdateRunningFile = Path.Combine(DataDir, "update-running.txt");
    /// <summary>지금 dist가 어느 커밋의 빌드인지. 업데이트가 끝날 때 마지막으로 쓴다.</summary>
    static readonly string BuiltFile = Path.Combine(Root, "dist", "built-commit");
    static readonly DateTime StartedExe = File.GetLastWriteTimeUtc(Application.ExecutablePath);
    static readonly string SettingsFile = Path.Combine(DataDir, "settings.txt");
    static readonly string ShortcutsFile = Path.Combine(DataDir, "menu.txt");

    readonly NotifyIcon icon = new NotifyIcon();
    readonly ContextMenuStrip menu = new ContextMenuStrip();
    readonly Control ui = new Control();
    readonly RegisteredWaitHandle openWait;
    readonly Dictionary<string, string> settings;

    readonly ToolStripMenuItem status;
    readonly ToolStripMenuItem openItem;
    readonly ToolStripMenuItem copyItem;
    readonly ToolStripMenuItem shortcuts;
    readonly ToolStripMenuItem restartItem;
    readonly ToolStripMenuItem stopItem;
    readonly ToolStripMenuItem folderItem;
    readonly ToolStripMenuItem windowItem;
    readonly ToolStripMenuItem autoStartItem;
    readonly ToolStripMenuItem secretaryItem;
    bool askingAccess;
    readonly ToolStripMenuItem autoUpdateItem;
    readonly ToolStripMenuItem updateItem;
    readonly System.Windows.Forms.Timer updateTimer = new System.Windows.Forms.Timer();

    OfficeServer server;
    /// <summary>끄거나 업데이트하는 중. 그동안 다른 명령을 받지 않는다.</summary>
    bool busy;
    bool updating;
    /// <summary>켜져 있는 서버의 빌드. 디스크의 빌드와 다르면 다시 켜야 한다.</summary>
    string serverBuild = "";
    bool openWhenReady;
    bool checking;
    /// <summary>새 버전이 있지만 미루는 이유. 없으면 null.</summary>
    string updateWaiting;

    public TrayApp(EventWaitHandle open, bool openAtStart)
    {
        IntPtr handle = ui.Handle; // 다른 스레드에서 BeginInvoke를 쓰려면 핸들이 있어야 한다.
        Directory.CreateDirectory(DataDir);
        settings = ReadPairs(SettingsFile);

        status = new ToolStripMenuItem();
        status.Enabled = false;
        openItem = Item("사무실 열기", OpenOffice);
        openItem.Font = new Font(openItem.Font, FontStyle.Bold);
        copyItem = Item("접속 주소 복사", CopyUrl);
        shortcuts = new ToolStripMenuItem("바로가기");
        restartItem = Item("서버 다시 시작", RestartServer);
        stopItem = Item("서버 중지", StopServer);
        folderItem = Item("시작 폴더 바꾸기...", ChooseFolder);
        windowItem = Item("별도 창으로 열기 (Edge)", ToggleWindow);
        autoStartItem = Item("Windows 시작 시 자동 실행", ToggleAutoStart);
        secretaryItem = Item("비서 연결", ToggleSecretary);
        autoUpdateItem = Item("자동 업데이트", ToggleAutoUpdate);
        updateItem = Item("업데이트 확인", delegate { CheckUpdate(true); });

        menu.Items.AddRange(new ToolStripItem[] {
            status, new ToolStripSeparator(),
            openItem, copyItem, shortcuts, new ToolStripSeparator(),
            restartItem, stopItem, Item("로그 보기", ShowLog), new ToolStripSeparator(),
            folderItem, windowItem, autoStartItem, secretaryItem, new ToolStripSeparator(),
            autoUpdateItem, updateItem, new ToolStripSeparator(),
            Item("종료", Quit),
        });
        menu.Opening += delegate { RefreshMenu(); };

        icon.Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        icon.ContextMenuStrip = menu;
        icon.MouseDoubleClick += delegate(object sender, MouseEventArgs e)
        {
            if (e.Button == MouseButtons.Left) Try(OpenOffice);
        };
        RefreshMenu();
        icon.Visible = true;

        openWait = ThreadPool.RegisterWaitForSingleObject(open, delegate
        {
            OnUi(delegate { Try(OpenOffice); });
        }, null, Timeout.Infinite, false);

        openWhenReady = openAtStart;
        // 업데이트하는 중에 껐다 켰으면 빌드가 끝난 뒤에 켠다. 지금 켜면 이전 빌드로 계속 돈다.
        Process running = RunningUpdate();
        if (running == null) StartServer();
        else WaitForUpdate(running, false);
        updateTimer.Interval = UpdateCheckMs;
        updateTimer.Tick += delegate { CheckUpdate(false); };
        updateTimer.Start();
    }

    // ── 서버 ──

    void StartServer()
    {
        if (server != null) return;
        if (!File.Exists(Path.Combine(Root, "dist", "cli.js")))
        {
            Warn("dist\\cli.js가 없습니다.\n이 파일을 pixel-agents-ko 폴더에 두고, 그 폴더에서 npm ci와 npm run build를 먼저 실행하세요.");
            return;
        }
        OfficeServer next = new OfficeServer(Root, LogFile);
        next.Ready += delegate(OfficeServer s) { OnUi(delegate { OnReady(s); }); };
        next.Exited += delegate(OfficeServer s) { OnUi(delegate { OnExited(s); }); };
        server = next;
        serverBuild = Read(BuiltFile);
        try { next.Start(StartFolder()); }
        catch (Exception e)
        {
            server = null;
            Warn("서버를 켜지 못했습니다. Node.js가 설치되어 있는지 확인하세요.\n\n" + e.Message);
        }
        RefreshMenu();
    }

    void OnReady(OfficeServer s)
    {
        if (s != server) return;
        RefreshMenu();
        Try(delegate { if (OfficeKeys.Connected(KeyDir)) OfficeKeys.Refresh(KeyDir, KeyUrl()); }); // 포트가 바뀌었을 수 있다.
        if (openWhenReady)
        {
            openWhenReady = false;
            Try(OpenOffice);
        }
        Try(AskFullAccess);
    }

    void OnExited(OfficeServer s)
    {
        if (s != server) return;
        server = null;
        RefreshMenu();
        if (!busy) icon.ShowBalloonTip(5000, Title, "서버가 예기치 않게 꺼졌습니다. '로그 보기'에서 원인을 확인하세요.", ToolTipIcon.Warning);
    }

    /// <summary>서버를 끈 뒤 화면 스레드에서 이어서 할 일을 한다.</summary>
    void StopThen(Action then)
    {
        busy = true;
        OfficeServer old = server;
        RefreshMenu();
        ThreadPool.QueueUserWorkItem(delegate
        {
            if (old != null) old.Stop();
            OnUi(delegate
            {
                server = null;
                busy = false;
                RefreshMenu();
                Try(then);
            });
        });
    }

    /// <summary>서버와 함께 사무실에서 켠 에이전트도 끝나므로 먼저 묻는다.</summary>
    bool ConfirmStop(string action)
    {
        return server == null || MessageBox.Show(
            "사무실에서 실행한 에이전트와 셸도 함께 종료됩니다.\n" + action,
            Title, MessageBoxButtons.OKCancel, MessageBoxIcon.Question,
            MessageBoxDefaultButton.Button2) == DialogResult.OK;
    }

    // ── 메뉴 ──

    void OpenOffice()
    {
        if (busy) return;
        if (server == null || server.Url == null)
        {
            openWhenReady = true;
            StartServer();
            return;
        }
        if (IsOn("window"))
        {
            try
            {
                Process.Start("msedge.exe", "--app=\"" + server.Url + "\"");
                return;
            }
            catch (System.ComponentModel.Win32Exception) { } // Edge가 없으면 기본 브라우저로 연다.
        }
        Process.Start(server.Url);
    }

    void CopyUrl()
    {
        if (server == null || server.Url == null) return;
        Clipboard.SetText(server.Url);
        icon.ShowBalloonTip(5000, Title, "접속 주소를 복사했습니다. 이 주소로 에이전트를 조작할 수 있으니 공유하지 마세요.", ToolTipIcon.Info);
    }

    void RestartServer()
    {
        if (server == null) { StartServer(); return; }
        if (ConfirmStop("서버를 다시 시작할까요?")) StopThen(StartServer);
    }

    void StopServer()
    {
        if (ConfirmStop("서버를 중지할까요?")) StopThen(delegate { });
    }

    void ShowLog()
    {
        if (File.Exists(LogFile)) Process.Start("notepad.exe", "\"" + LogFile + "\"");
    }

    void ChooseFolder()
    {
        using (FolderBrowserDialog dialog = new FolderBrowserDialog())
        {
            dialog.Description = "사무실의 기본 폴더를 고르세요. 이 폴더의 Claude Code 세션이 사무실에 나타납니다.";
            dialog.SelectedPath = StartFolder();
            if (dialog.ShowDialog() != DialogResult.OK || dialog.SelectedPath == StartFolder()) return;
            Save("folder", dialog.SelectedPath);
        }
        if (server != null && ConfirmStop("바뀐 폴더를 적용하도록 지금 다시 시작할까요?")) StopThen(StartServer);
    }

    void ToggleWindow()
    {
        Save("window", IsOn("window") ? "off" : "on");
    }

    void ToggleAutoStart()
    {
        using (RegistryKey key = Registry.CurrentUser.CreateSubKey(RunKey))
        {
            if (IsAutoStart()) key.DeleteValue(RunName, false);
            else key.SetValue(RunName, AutoStartCommand());
        }
    }

    // ── 비서 연결: 사무실 밖의 비서(ai-biseo)가 쓸 접속 키를 만들고 지운다 ──

    void ToggleSecretary()
    {
        if (OfficeKeys.Connected(KeyDir))
        {
            OfficeKeys.Delete(KeyDir);
            icon.ShowBalloonTip(5000, Title, "비서 연결을 끊었습니다.", ToolTipIcon.Info);
            return;
        }
        if (server == null || server.Url == null)
        {
            Warn("서버가 켜진 뒤에 다시 누르세요.");
            return;
        }
        if (MessageBox.Show(
            "비서(ai-biseo)가 나 대신 사무실의 모든 기능을 쓸 수 있게 합니다. 폴더와 캐릭터 삭제,\n"
            + "PC 셸 명령 실행, 에이전트의 승인 요청에 답하기도 포함됩니다.\n"
            + "비서가 아닌 세션이 쓸 제한된 팀원 키(team.json)도 함께 만듭니다.\n\n"
            + "이 PC에서 내 계정으로 실행되는 프로그램은 접속 키를 읽을 수 있습니다.\n\n연결할까요?",
            Title, MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK) return;
        OfficeKeys.Write(KeyDir, KeyUrl(), true);
        icon.ShowBalloonTip(5000, Title, "비서를 연결했습니다. Paseo의 비서 폴더에서 새 세션을 여세요.", ToolTipIcon.Info);
    }

    /// <summary>
    /// 전체 권한이 생기기 전에 연결한 비서에게 그 권한을 줄지 한 번만 묻는다. 답하기 전과 거절한
    /// 뒤에는 이전 권한 그대로다. 나중에 바꾸려면 비서 연결을 껐다 켠다.
    /// </summary>
    void AskFullAccess()
    {
        if (askingAccess || !OfficeKeys.NeedsAnswer(KeyDir)) return;
        askingAccess = true;
        try
        {
            bool full = MessageBox.Show(
                "연결된 비서(ai-biseo)에게 사무실의 전체 권한을 줄까요?\n\n"
                + "예: 폴더와 캐릭터 등록·수정·삭제, PC 셸 명령 실행, 에이전트의 승인 요청에 답하기까지 나 대신 할 수 있습니다.\n"
                + "아니요: 지금까지 하던 일(에이전트 실행·지시·종료, 배치 수정)만 계속합니다.\n\n"
                + "나중에 바꾸려면 비서 연결을 껐다 켜세요.",
                Title, MessageBoxButtons.YesNo, MessageBoxIcon.Question,
                MessageBoxDefaultButton.Button2) == DialogResult.Yes;
            // 묻는 동안 연결을 끊거나 서버가 꺼졌으면 적지 않는다. 연결이 남아 있으면 다음에 다시 묻는다.
            if (!OfficeKeys.NeedsAnswer(KeyDir) || server == null || server.Url == null) return;
            OfficeKeys.Write(KeyDir, KeyUrl(), full);
        }
        finally { askingAccess = false; }
    }

    /// <summary>지금 켜진 서버의 MCP 주소</summary>
    string KeyUrl()
    {
        return "http://127.0.0.1:" + new Uri(server.Url).Port + "/mcp";
    }

    // ── 업데이트: 새 커밋이 있으면 tray/update.mjs로 다시 빌드한다 ──

    void ToggleAutoUpdate()
    {
        Save("autoupdate", IsAutoUpdate() ? "off" : "on");
        updateWaiting = null;
        CheckUpdate(false);
    }

    bool IsAutoUpdate()
    {
        return !settings.ContainsKey("autoupdate") || IsOn("autoupdate");
    }

    /// <summary>
    /// 새 커밋이 있으면 업데이트한다. 자동일 때는 사무실에서 실행 중인 것이 없을 때만 하고,
    /// 메뉴에서 눌렀을 때(manual)는 결과를 알리고 끝낼 것이 있으면 묻는다.
    /// </summary>
    void CheckUpdate(bool manual)
    {
        OfficeServer current = server;
        if (checking || busy) return;
        if (!manual && (!IsAutoUpdate() || current == null || current.Url == null)) return;
        checking = true;
        RefreshMenu();
        ThreadPool.QueueUserWorkItem(delegate
        {
            int code = -1;
            bool working = false;
            bool stale = false;
            try
            {
                ProcessStartInfo info = new ProcessStartInfo("node", "tray\\update.mjs --check" + (manual ? " --retry" : ""));
                info.WorkingDirectory = Root;
                info.UseShellExecute = false;
                info.CreateNoWindow = true;
                using (Process check = Process.Start(info))
                {
                    check.WaitForExit();
                    code = check.ExitCode;
                }
                // 새로 받을 것은 없어도 디스크의 빌드가 켜져 있는 서버보다 새것일 수 있다.
                string built = Read(BuiltFile);
                stale = code != UpdateReady && current != null && built != "" && built != serverBuild;
                if (code == UpdateReady || code == UpdateDirty || stale) working = current != null && current.HasWork();
            }
            catch (Exception) { } // 자동이면 다음 차례에 다시 본다.
            OnUi(delegate
            {
                checking = false;
                updateWaiting = code == UpdateDirty ? "커밋하지 않은 변경이 있음"
                    : (code == UpdateReady || stale) && working ? "에이전트가 끝나면 시작" : null;
                RefreshMenu();
                if (busy || server != current) return;
                if (stale && (manual ? !working || ConfirmStop("새 버전으로 다시 시작할까요?") : !working && IsAutoUpdate()))
                {
                    StopThen(StartNewBuild);
                    return;
                }
                if (stale && manual) return;
                bool go = manual ? AskUpdate(code, working) : code == UpdateReady && !working && IsAutoUpdate();
                if (!go) return;
                icon.ShowBalloonTip(5000, Title, "새 버전으로 업데이트합니다. 1분쯤 걸리고, 끝나면 사무실이 저절로 다시 켜집니다. 끄지 말고 기다려 주세요.", ToolTipIcon.Info);
                StopThen(RunUpdate);
            });
        });
    }

    /// <summary>직접 확인한 결과를 알리고, 업데이트할지 정한다.</summary>
    bool AskUpdate(int code, bool working)
    {
        if (code == 0)
        {
            icon.ShowBalloonTip(5000, Title, "최신 버전입니다. (v" + Version() + ")", ToolTipIcon.Info);
            return false;
        }
        if (code == UpdateOffline)
        {
            icon.ShowBalloonTip(5000, Title, "GitHub에 연결하지 못해 새 버전을 확인하지 못했습니다.", ToolTipIcon.Warning);
            return false;
        }
        if (code != UpdateReady && code != UpdateDirty)
        {
            Warn("업데이트를 확인하지 못했습니다. Node.js와 Git이 설치되어 있는지 확인하세요.");
            return false;
        }
        if (code == UpdateDirty && MessageBox.Show(
            "커밋하지 않은 변경이 있습니다. 그 변경도 넣어 업데이트할까요?",
            Title, MessageBoxButtons.OKCancel, MessageBoxIcon.Question,
            MessageBoxDefaultButton.Button2) != DialogResult.OK) return false;
        return !working || ConfirmStop("지금 업데이트할까요?");
    }

    static string Version()
    {
        try { return Regex.Match(File.ReadAllText(Path.Combine(Root, "package.json")), "\"version\": \"([^\"]+)\"").Groups[1].Value; }
        catch (IOException) { return "?"; }
    }

    /// <summary>창 없이 빌드하고 출력을 update.log에 남긴다.</summary>
    void RunUpdate()
    {
        ProcessStartInfo info = new ProcessStartInfo("cmd.exe",
            "/s /c \"node tray\\update.mjs > \"" + UpdateLogFile + "\" 2>&1\"");
        info.CreateNoWindow = true;
        info.WorkingDirectory = Root;
        info.UseShellExecute = false;
        Process update = new Process();
        update.StartInfo = info;
        try { update.Start(); }
        catch
        {
            StartServer();
            throw;
        }
        WaitForUpdate(update, true);
    }

    /// <summary>업데이트가 끝나면 서버를 켠다. mine: 이 프로그램이 시작한 업데이트라 결과를 알 수 있다.</summary>
    void WaitForUpdate(Process update, bool mine)
    {
        busy = true;
        updating = true;
        RefreshMenu();
        ThreadPool.QueueUserWorkItem(delegate
        {
            update.WaitForExit();
            bool failed = mine && update.ExitCode != 0;
            OnUi(delegate
            {
                busy = false;
                updating = false;
                if (failed)
                    icon.ShowBalloonTip(5000, Title, "업데이트하지 못해 이전 버전으로 계속합니다. 원인은 " + UpdateLogFile + "에 있습니다.", ToolTipIcon.Warning);
                Try(StartNewBuild);
            });
        });
    }

    /// <summary>서버를 켠다. 이 프로그램도 새로 만들어졌으면 새 프로그램이 대신 켠다.</summary>
    void StartNewBuild()
    {
        string exe = Application.ExecutablePath;
        if (File.Exists(exe) && File.GetLastWriteTimeUtc(exe) != StartedExe)
        {
            Process.Start(exe, openWhenReady ? "--updated" : "--updated --background");
            Close();
            return;
        }
        StartServer();
    }

    /// <summary>지금 빌드 중인 업데이트. 없으면 null.</summary>
    static Process RunningUpdate()
    {
        try
        {
            Process update = Process.GetProcessById(int.Parse(Read(UpdateRunningFile)));
            // 번호는 다른 프로그램이 다시 쓸 수 있으니, 파일을 쓴 node인지 본다.
            if (update.ProcessName == "node" && update.StartTime.ToUniversalTime() <= File.GetLastWriteTimeUtc(UpdateRunningFile)) return update;
        }
        catch (Exception) { }
        return null;
    }

    static string Read(string file)
    {
        try { return File.ReadAllText(file).Trim(); }
        catch (IOException) { return ""; }
        catch (UnauthorizedAccessException) { return ""; }
    }

    void Quit()
    {
        if (updating && MessageBox.Show(
            "업데이트하는 중입니다. 끝나면 사무실이 저절로 다시 켜집니다.\n그래도 종료할까요?",
            Title, MessageBoxButtons.OKCancel, MessageBoxIcon.Question,
            MessageBoxDefaultButton.Button2) != DialogResult.OK) return;
        if (ConfirmStop("Pixel Agents를 종료할까요?")) StopThen(Close);
    }

    void Close()
    {
        updateTimer.Stop();
        openWait.Unregister(null);
        icon.Visible = false;
        ExitThread();
    }

    void RefreshMenu()
    {
        bool ready = server != null && server.Url != null;
        string text = updating ? "업데이트 중... 끝나면 다시 켜집니다" : busy ? "처리 중..." : ready ? "실행 중 · v" + Version() + " · 포트 " + new Uri(server.Url).Port : server != null ? "시작하는 중..." : "중지됨";
        status.Text = text;
        icon.Text = Title + " (" + text + ")";
        openItem.Enabled = !busy;
        copyItem.Enabled = ready && !busy;
        restartItem.Text = server == null ? "서버 시작" : "서버 다시 시작";
        restartItem.Enabled = !busy;
        stopItem.Enabled = server != null && !busy;
        folderItem.Enabled = !busy;
        updateItem.Enabled = !busy && !checking;
        updateItem.Text = checking ? "업데이트 확인 중..." : "업데이트 확인";
        folderItem.ToolTipText = StartFolder();
        windowItem.Checked = IsOn("window");
        autoStartItem.Checked = IsAutoStart();
        secretaryItem.Checked = OfficeKeys.Connected(KeyDir);
        autoUpdateItem.Checked = IsAutoUpdate();
        autoUpdateItem.Text = updateWaiting == null ? "자동 업데이트" : "자동 업데이트 (대기: " + updateWaiting + ")";
        FillShortcuts();
    }

    // ── 바로가기: 사용자가 menu.txt에 적은 메뉴 ──

    void FillShortcuts()
    {
        shortcuts.DropDownItems.Clear();
        foreach (KeyValuePair<string, string> pair in ReadPairs(ShortcutsFile))
        {
            string target = pair.Value;
            shortcuts.DropDownItems.Add(Item(pair.Key, delegate { RunShortcut(target); }));
        }
        if (shortcuts.DropDownItems.Count > 0) shortcuts.DropDownItems.Add(new ToolStripSeparator());
        shortcuts.DropDownItems.Add(Item("바로가기 편집...", EditShortcuts));
    }

    static void RunShortcut(string target)
    {
        string path = Environment.ExpandEnvironmentVariables(target).Trim('"');
        if (Regex.IsMatch(target, "^https?://") || File.Exists(path) || Directory.Exists(path))
        {
            Process.Start(path);
            return;
        }
        ProcessStartInfo info = new ProcessStartInfo("cmd.exe", "/s /k \"" + target + "\"");
        info.WorkingDirectory = Environment.GetFolderPath(Environment.SpecialFolder.UserProfile);
        Process.Start(info);
    }

    static void EditShortcuts()
    {
        if (!File.Exists(ShortcutsFile))
        {
            File.WriteAllText(ShortcutsFile, string.Join("\r\n", new[] {
                "# 한 줄에 하나씩 '이름 = 주소, 폴더, 파일 또는 명령'으로 적고 저장하면 메뉴에 나타납니다.",
                "# '#'으로 시작하는 줄은 무시합니다.",
                "",
                "# 작업 폴더 = C:\\.ai",
                "# GitHub = https://github.com",
                "# Claude Code = claude",
                "",
            }), new UTF8Encoding(true));
        }
        Process.Start("notepad.exe", "\"" + ShortcutsFile + "\"");
    }

    // ── 설정 ──

    string StartFolder()
    {
        string folder;
        return settings.TryGetValue("folder", out folder) && Directory.Exists(folder) ? folder : Root;
    }

    bool IsOn(string key)
    {
        string value;
        return settings.TryGetValue(key, out value) && value == "on";
    }

    void Save(string key, string value)
    {
        settings[key] = value;
        List<string> lines = new List<string>();
        foreach (KeyValuePair<string, string> pair in settings) lines.Add(pair.Key + " = " + pair.Value);
        File.WriteAllLines(SettingsFile, lines.ToArray(), new UTF8Encoding(true));
    }

    static string AutoStartCommand()
    {
        return "\"" + Application.ExecutablePath + "\" --background";
    }

    static bool IsAutoStart()
    {
        using (RegistryKey key = Registry.CurrentUser.OpenSubKey(RunKey))
            return key != null && (key.GetValue(RunName) as string) == AutoStartCommand();
    }

    /// <summary>"이름 = 값" 줄을 읽는다. 없거나 읽을 수 없으면 빈 목록.</summary>
    static Dictionary<string, string> ReadPairs(string file)
    {
        Dictionary<string, string> pairs = new Dictionary<string, string>();
        string[] lines;
        try { lines = File.ReadAllLines(file); }
        catch (IOException) { return pairs; }
        catch (UnauthorizedAccessException) { return pairs; }
        foreach (string line in lines)
        {
            int at = line.IndexOf('=');
            if (at < 1 || line.TrimStart().StartsWith("#")) continue;
            string value = line.Substring(at + 1).Trim();
            if (value != "") pairs[line.Substring(0, at).Trim()] = value;
        }
        return pairs;
    }

    // ── 도우미 ──

    static ToolStripMenuItem Item(string text, Action run)
    {
        ToolStripMenuItem item = new ToolStripMenuItem(text);
        item.Click += delegate { Try(run); };
        return item;
    }

    static void Try(Action run)
    {
        try { run(); }
        catch (Exception e) { Warn(e.Message); }
    }

    static void Warn(string text)
    {
        MessageBox.Show(text, Title, MessageBoxButtons.OK, MessageBoxIcon.Warning);
    }

    void OnUi(Action run)
    {
        try { ui.BeginInvoke(run); }
        catch (InvalidOperationException) { } // 프로그램이 끝나는 중
    }

    protected override void Dispose(bool disposing)
    {
        if (disposing)
        {
            updateTimer.Dispose();
            icon.Dispose();
            menu.Dispose();
            ui.Dispose();
        }
        base.Dispose(disposing);
    }
}

/// <summary>
/// 사무실 밖에서 접속하는 키: 비서의 secretary.json과 팀원의 team.json. 서버(server/src/mcp/secretary.ts)와
/// ai-biseo가 요청할 때마다 읽는다. 비서 키에 "access": "full"이 있어야 전체 권한이고, 사용자가 그러라고
/// 했을 때만 적는다. team.json은 그 답을 받은 뒤에 생기므로, 없으면 아직 묻지 않은 것이다.
/// </summary>
static class OfficeKeys
{
    const string Full = ", \"access\": \"full\"";

    static string Secretary(string dir) { return Path.Combine(dir, "secretary.json"); }
    static string Team(string dir) { return Path.Combine(dir, "team.json"); }

    public static bool Connected(string dir) { return File.Exists(Secretary(dir)); }

    public static bool NeedsAnswer(string dir) { return Connected(dir) && !File.Exists(Team(dir)); }

    public static void Write(string dir, string url, bool full)
    {
        WriteKey(Secretary(dir), url, full ? Full : "");
        WriteKey(Team(dir), url, "");
    }

    /// <summary>새 주소와 새 키를 적는다. 권한은 사용자가 정한 그대로 둔다.</summary>
    public static void Refresh(string dir, string url)
    {
        if (NeedsAnswer(dir)) WriteKey(Secretary(dir), url, "");
        else Write(dir, url, File.ReadAllText(Secretary(dir)).Contains(Full));
    }

    public static void Delete(string dir)
    {
        File.Delete(Secretary(dir));
        File.Delete(Team(dir));
    }

    static void WriteKey(string file, string url, string access)
    {
        byte[] key = new byte[32];
        using (RandomNumberGenerator random = RandomNumberGenerator.Create()) random.GetBytes(key);
        string token = BitConverter.ToString(key).Replace("-", "").ToLowerInvariant();
        File.WriteAllText(file, "{ \"url\": \"" + url + "\", \"token\": \"" + token + "\"" + access + " }\n");
    }
}
