// Pixel Agents 트레이 프로그램. 서버(node dist/cli.js)를 창 없이 켜고 끈다.
// Windows에 들어 있는 컴파일러로 만들기 때문에 C# 5 문법만 쓴다. 빌드: npm run tray
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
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

    static readonly string Root = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
    static readonly string DataDir = Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".pixel-agents", "tray");
    /// <summary>비서의 접속 키. 서버(server/src/mcp/secretary.ts)와 ai-biseo가 읽는다.</summary>
    static readonly string SecretaryFile = Path.Combine(Path.GetDirectoryName(DataDir), "secretary.json");
    static readonly string LogFile = Path.Combine(DataDir, "server.log");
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
    readonly ToolStripMenuItem updateItem;

    OfficeServer server;
    /// <summary>끄거나 업데이트하는 중. 그동안 다른 명령을 받지 않는다.</summary>
    bool busy;
    bool openWhenReady;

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
        updateItem = Item("업데이트...", Update);

        menu.Items.AddRange(new ToolStripItem[] {
            status, new ToolStripSeparator(),
            openItem, copyItem, shortcuts, new ToolStripSeparator(),
            restartItem, stopItem, Item("로그 보기", ShowLog), new ToolStripSeparator(),
            folderItem, windowItem, autoStartItem, secretaryItem, updateItem, new ToolStripSeparator(),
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
        StartServer();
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
        Try(delegate { if (File.Exists(SecretaryFile)) ConnectSecretary(); }); // 포트가 바뀌었을 수 있다.
        if (!openWhenReady) return;
        openWhenReady = false;
        Try(OpenOffice);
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
        if (File.Exists(SecretaryFile))
        {
            File.Delete(SecretaryFile);
            icon.ShowBalloonTip(5000, Title, "비서 연결을 끊었습니다.", ToolTipIcon.Info);
            return;
        }
        if (server == null || server.Url == null)
        {
            Warn("서버가 켜진 뒤에 다시 누르세요.");
            return;
        }
        if (MessageBox.Show(
            "비서(ai-biseo)가 사무실 에이전트를 실행, 지시, 종료하고 배치를 바꿀 수 있게 합니다.\n"
            + "이 PC에서 내 계정으로 실행되는 프로그램은 접속 키를 읽을 수 있습니다.\n\n연결할까요?",
            Title, MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK) return;
        ConnectSecretary();
        icon.ShowBalloonTip(5000, Title, "비서를 연결했습니다. Paseo의 비서 폴더에서 새 세션을 여세요.", ToolTipIcon.Info);
    }

    /// <summary>지금 켜진 서버의 주소와 새 키를 적는다. 비서는 요청할 때마다 다시 읽는다.</summary>
    void ConnectSecretary()
    {
        byte[] key = new byte[32];
        using (RandomNumberGenerator random = RandomNumberGenerator.Create()) random.GetBytes(key);
        string token = BitConverter.ToString(key).Replace("-", "").ToLowerInvariant();
        int port = new Uri(server.Url).Port;
        File.WriteAllText(SecretaryFile,
            "{ \"url\": \"http://127.0.0.1:" + port + "/mcp\", \"token\": \"" + token + "\" }\n");
    }

    void Update()
    {
        if (!ConfirmStop("서버를 끄고 업데이트할까요?")) return;
        if (server == null && MessageBox.Show("최신 버전을 내려받아 다시 빌드할까요?", Title,
            MessageBoxButtons.OKCancel, MessageBoxIcon.Question) != DialogResult.OK) return;
        StopThen(RunUpdate);
    }

    void RunUpdate()
    {
        DateTime before = File.GetLastWriteTimeUtc(Application.ExecutablePath);
        ProcessStartInfo info = new ProcessStartInfo("cmd.exe",
            "/s /c \"title Pixel Agents 업데이트 && git pull --ff-only && npm ci && npm run build && npm run tray"
            + " || (echo. & echo 업데이트하지 못했습니다. 위의 메시지를 확인하세요. & pause & exit /b 1)\"");
        info.WorkingDirectory = Root;
        info.UseShellExecute = false;
        Process update = new Process();
        update.StartInfo = info;
        update.EnableRaisingEvents = true;
        update.Exited += delegate
        {
            OnUi(delegate
            {
                busy = false;
                string exe = Application.ExecutablePath;
                if (update.ExitCode == 0 && File.Exists(exe) && File.GetLastWriteTimeUtc(exe) != before)
                {
                    Process.Start(exe, "--updated");
                    Close();
                    return;
                }
                StartServer();
            });
        };
        busy = true;
        try { update.Start(); }
        catch
        {
            busy = false;
            StartServer();
            throw;
        }
        finally { RefreshMenu(); }
    }

    void Quit()
    {
        if (ConfirmStop("Pixel Agents를 종료할까요?")) StopThen(Close);
    }

    void Close()
    {
        openWait.Unregister(null);
        icon.Visible = false;
        ExitThread();
    }

    void RefreshMenu()
    {
        bool ready = server != null && server.Url != null;
        string text = busy ? "처리 중..." : ready ? "실행 중 · 포트 " + new Uri(server.Url).Port : server != null ? "시작하는 중..." : "중지됨";
        status.Text = text;
        icon.Text = Title + " (" + text + ")";
        openItem.Enabled = !busy;
        copyItem.Enabled = ready && !busy;
        restartItem.Text = server == null ? "서버 시작" : "서버 다시 시작";
        restartItem.Enabled = !busy;
        stopItem.Enabled = server != null && !busy;
        folderItem.Enabled = updateItem.Enabled = !busy;
        folderItem.ToolTipText = StartFolder();
        windowItem.Checked = IsOn("window");
        autoStartItem.Checked = IsAutoStart();
        secretaryItem.Checked = File.Exists(SecretaryFile);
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
            icon.Dispose();
            menu.Dispose();
            ui.Dispose();
        }
        base.Dispose(disposing);
    }
}
