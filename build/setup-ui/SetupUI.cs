// Окно установщика Slide-Mind. Сам ничего не устанавливает: показывает ход установки, которую делает NSIS
// (см. build/installer.nsh), и в конце запускает программу. Собирается в build/afterPack.js компилятором из Windows (C# 5).
//   SetupUI.exe ui <pid установщика> <его временная папка> <папка программы> <размер в КБ> <версия>
//   SetupUI.exe close <папка программы>      закрыть запущенную программу и дождаться этого
using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Effects;
using System.Windows.Media.Imaging;
using System.Windows.Shapes;
using Path = System.IO.Path;

[assembly: AssemblyTitle("Slide-Mind Setup")]
[assembly: AssemblyProduct("Slide-Mind")]
[assembly: AssemblyCompany("Slide-Mind")]

static class Program
{
    const string AppExe = "Slide-Mind.exe";
    const string ReleasePage = "https://github.com/Slide-mine-developer/slide-mind/releases/latest";

    [STAThread]
    static int Main(string[] a)
    {
        try
        {
            if (a.Length == 2 && a[0] == "close") { CloseApp(a[1]); return 0; }
            if (a.Length == 6 && a[0] == "ui")
            {
                long kb; long.TryParse(a[4], out kb);
                new Application().Run(new SetupWindow(int.Parse(a[1]), a[2], a[3], kb * 1024, a[5]));
                return 0;
            }
        }
        catch (Exception) { }
        return 1;
    }

    // Сначала просим закрыться по-хорошему, чтобы сохранился открытый проект
    static void CloseApp(string dir)
    {
        string exe = Path.Combine(dir, AppExe);
        for (int i = 0; i < 60; i++)
        {
            bool any = false;
            foreach (Process p in Process.GetProcessesByName("Slide-Mind"))
            {
                try
                {
                    if (!string.Equals(p.MainModule.FileName, exe, StringComparison.OrdinalIgnoreCase)) continue;
                    any = true;
                    if (i == 5 && p.MainWindowHandle != IntPtr.Zero) p.CloseMainWindow();
                    if (i > 40) p.Kill();
                }
                catch (Exception) { }
            }
            if (!any) return;
            Thread.Sleep(150);
        }
    }

    class SetupWindow : Window
    {
        const double TrackX = 92, TrackW = 576;
        readonly int pid; readonly string plugins, inst, done; readonly long total; readonly string[] tx; readonly bool update;
        readonly Canvas root = new Canvas();
        readonly TextBlock sub, status;
        readonly Canvas list = new Canvas(), bar = new Canvas();
        readonly Rectangle fill; readonly Border knob; readonly Button close;
        double target, shown; bool finished, failed; long lastTick;

        // sub install, sub update, p1..p3, prepare, installing, finishing, done, fail title, fail text, download, close
        static string[] Texts()
        {
            string l = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;
            // язык, выбранный в самой программе, важнее языка Windows
            try
            {
                string s = File.ReadAllText(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "slide-mind", "settings.json"));
                int i = s.IndexOf("\"lang\":\"", StringComparison.Ordinal);
                if (i >= 0) l = s.Substring(i + 8, 2);
            }
            catch (Exception) { }
            if (l == "ru") return new[] { "Презентации и конспекты с ИИ", "Устанавливаю новую версию", "Презентации, конспекты и карточки по любой теме", "Сохраняет в PowerPoint, Word и PDF", "Проекты хранятся на вашем компьютере", "Подготовка", "Устанавливаю", "Почти готово", "Готово, открываю Slide-Mind", "Установка не завершилась", "Закройте Slide-Mind, если программа открыта, и запустите установщик ещё раз. Если не поможет, скачайте его заново: файл мог повредиться или его остановил антивирус. Ваши проекты не затронуты.", "Скачать заново", "Закрыть" };
            if (l == "ro") return new[] { "Prezentări și notițe cu IA", "Instalez versiunea nouă", "Prezentări, notițe și cartonașe pe orice temă", "Salvează în PowerPoint, Word și PDF", "Proiectele rămân pe calculatorul tău", "Pregătire", "Se instalează", "Aproape gata", "Gata, deschid Slide-Mind", "Instalarea nu s-a încheiat", "Închide Slide-Mind dacă programul este deschis și pornește din nou instalarea. Dacă nu ajută, descarcă fișierul din nou: poate fi deteriorat sau oprit de antivirus. Proiectele tale nu au fost afectate.", "Descarcă din nou", "Închide" };
            return new[] { "AI presentations and notes", "Installing the new version", "Presentations, notes and flashcards on any topic", "Saves to PowerPoint, Word and PDF", "Projects stay on your computer", "Preparing", "Installing", "Almost done", "Done, opening Slide-Mind", "Setup did not finish", "Close Slide-Mind if it is open and run the installer again. If that does not help, download it again: the file may be damaged or blocked by antivirus. Your projects are not affected.", "Download again", "Close" };
        }

        public SetupWindow(int pid, string plugins, string inst, long total, string version)
        {
            this.pid = pid; this.plugins = plugins; this.inst = inst; this.total = Math.Max(total, 1);
            done = Path.Combine(Path.GetDirectoryName(Assembly.GetExecutingAssembly().Location), "done.txt");
            update = File.Exists(Path.Combine(inst, AppExe));
            tx = Texts();

            Title = "Slide-Mind"; WindowStyle = WindowStyle.None; ResizeMode = ResizeMode.CanMinimize;
            SizeToContent = SizeToContent.WidthAndHeight; WindowStartupLocation = WindowStartupLocation.CenterScreen;
            Background = new SolidColorBrush(Color.FromRgb(13, 13, 15)); Foreground = Brushes.White;
            FontFamily = new FontFamily("Segoe UI"); FontSize = 15; UseLayoutRounding = true;
            BitmapImage bg = Picture("bg.png"); Icon = Picture("icon.png");
            root.Width = 760; root.Height = 512; Content = root;
            Image art = new Image { Source = bg, Width = 760, Height = 512, Stretch = Stretch.Fill };
            RenderOptions.SetBitmapScalingMode(art, BitmapScalingMode.HighQuality);
            root.Children.Add(art);

            sub = Text(tx[update ? 1 : 0], 14.5, 0.66, 176, 135, 480);
            TextBlock ver = Text(version, 13, 0.45, 0, 135, 0); Canvas.SetLeft(ver, double.NaN); Canvas.SetRight(ver, 92); ver.Width = double.NaN;
            root.Children.Add(sub); root.Children.Add(ver);
            for (int i = 0; i < 3; i++)
            {
                double y = 190 + 32 * i;
                list.Children.Add(new Polyline { Points = new PointCollection { new Point(98, y + 11), new Point(102, y + 15), new Point(109, y + 7) }, Stroke = Brushes.White, StrokeThickness = 1.4 });
                list.Children.Add(Text(tx[2 + i], 15, 1, 124, y, 540));
            }
            root.Children.Add(list);

            status = Text(tx[5], 15, 1, TrackX, 388, 560);
            bar.Children.Add(status);
            bar.Children.Add(Box(TrackX, 420, TrackW, 8, 4, Alpha(0.2)));
            fill = Box(TrackX, 420, 18, 8, 4, Brushes.White); bar.Children.Add(fill);
            LinearGradientBrush glass = new LinearGradientBrush { StartPoint = new Point(0, 0), EndPoint = new Point(1, 0) };
            glass.GradientStops.Add(new GradientStop(Color.FromArgb(217, 255, 255, 255), 0));
            glass.GradientStops.Add(new GradientStop(Color.FromArgb(64, 255, 255, 255), .55));
            glass.GradientStops.Add(new GradientStop(Color.FromArgb(140, 120, 120, 124), 1));
            knob = new Border { Width = 36, Height = 20, CornerRadius = new CornerRadius(10), Background = glass, BorderBrush = Alpha(.75), BorderThickness = new Thickness(1.2),
                Effect = new DropShadowEffect { BlurRadius = 10, ShadowDepth = 2, Direction = 270, Opacity = .5 } };
            Canvas.SetTop(knob, 414); bar.Children.Add(knob);
            root.Children.Add(bar);

            Button min = Corner("M0,5 L10,5", 672); min.Click += delegate { WindowState = WindowState.Minimized; };
            close = Corner("M0,0 L10,10 M10,0 L0,10", 716); close.Click += delegate { Close(); };
            close.Visibility = Visibility.Hidden; // во время установки закрывать нечего: она идёт в другом процессе
            Canvas.SetLeft(min, 716);
            root.Children.Add(min); root.Children.Add(close);
            close.IsVisibleChanged += delegate { Canvas.SetLeft(min, 672); };

            MouseLeftButtonDown += delegate { try { DragMove(); } catch (InvalidOperationException) { } };
            Closing += delegate(object o, System.ComponentModel.CancelEventArgs e) { if (!finished && !failed) e.Cancel = true; };
            SourceInitialized += delegate { int round = 2; try { DwmSetWindowAttribute(new WindowInteropHelper(this).Handle, 33, ref round, 4); } catch (Exception) { } };
            Loaded += delegate { Activate(); new Thread(Watch) { IsBackground = true }.Start(); };
            CompositionTarget.Rendering += Step;
            Place();
        }

        // ---------- ход установки ----------
        void Watch()
        {
            string outDir = Path.Combine(plugins, "7z-out");
            Process setup = null;
            try { setup = Process.GetProcessById(pid); } catch (ArgumentException) { }
            double p = 0;
            while (true)
            {
                bool gone = setup == null || setup.HasExited;
                if (File.Exists(done))
                {
                    // ждём, пока установщик закончит совсем, и только потом открываем программу
                    if (!gone) setup.WaitForExit(15000);
                    Ui(delegate { target = 1; status.Text = tx[8]; });
                    Thread.Sleep(500);
                    bool ok = Launch();
                    if (ok) { Thread.Sleep(1300); Ui(delegate { finished = true; Close(); }); }
                    else Ui(Fail);
                    return;
                }
                if (gone) { Ui(Fail); return; }

                double unpacked = Math.Min(1, Size(outDir) / (double)total);
                if (unpacked <= 0) p = Math.Min(.07, p + .002);               // закрываем программу, убираем старую версию
                else if (unpacked < .985) p = Math.Max(p, .07 + .68 * unpacked); // распаковка: настоящий размер на диске
                else p = Math.Max(p, .75 + .22 * Math.Min(1, Size(inst) / (double)total)); // копирование в папку программы
                double now = p; string s = unpacked <= 0 ? tx[5] : p > .95 ? tx[7] : tx[6];
                Ui(delegate { target = now; status.Text = s; });
                Thread.Sleep(150);
            }
        }

        static long Size(string dir)
        {
            long n = 0;
            try { foreach (FileInfo f in new DirectoryInfo(dir).EnumerateFiles("*", SearchOption.AllDirectories)) n += f.Length; }
            catch (Exception) { }
            return n;
        }

        bool Launch()
        {
            string exe = Path.Combine(inst, AppExe);
            try { Process.Start(new ProcessStartInfo(exe) { UseShellExecute = true, WorkingDirectory = inst }); return true; }
            catch (Exception) { return false; }
        }

        void Fail()
        {
            failed = true;
            sub.Text = tx[9]; list.Children.Clear(); bar.Visibility = Visibility.Hidden; close.Visibility = Visibility.Visible;
            list.Children.Add(new TextBlock { Text = tx[10], FontSize = 16, LineHeight = 24, TextWrapping = TextWrapping.Wrap, Width = 572 });
            Canvas.SetLeft(list.Children[0], 92); Canvas.SetTop(list.Children[0], 192);
            StackPanel row = new StackPanel { Orientation = Orientation.Horizontal };
            row.Children.Add(Pill(tx[11], true, delegate { try { Process.Start(new ProcessStartInfo(ReleasePage) { UseShellExecute = true }); } catch (Exception) { } Close(); }));
            row.Children.Add(Pill(tx[12], false, delegate { Close(); }));
            Canvas.SetLeft(row, 92); Canvas.SetTop(row, 385); root.Children.Add(row);
        }

        void Ui(Action a) { try { Dispatcher.Invoke(a); } catch (Exception) { } }

        void Step(object o, EventArgs e)
        {
            long t = Environment.TickCount; double dt = lastTick == 0 ? 16 : Math.Min(100, t - lastTick); lastTick = t;
            if (shown == target) return;
            shown += (target - shown) * (1 - Math.Pow(.99, dt));
            if (Math.Abs(target - shown) < .001) shown = target;
            Place();
        }
        void Place() { double x = 18 + (TrackW - 36) * shown; fill.Width = x; Canvas.SetLeft(knob, TrackX + x - 18); }

        // ---------- элементы ----------
        static Brush Alpha(double a) { return new SolidColorBrush(Color.FromArgb((byte)(a * 255), 255, 255, 255)); }
        static TextBlock Text(string s, double size, double alpha, double x, double y, double w)
        {
            TextBlock t = new TextBlock { Text = s, FontSize = size, Foreground = Alpha(alpha), Width = w };
            Canvas.SetLeft(t, x); Canvas.SetTop(t, y); return t;
        }
        static Rectangle Box(double x, double y, double w, double h, double r, Brush b)
        {
            Rectangle q = new Rectangle { Width = w, Height = h, RadiusX = r, RadiusY = r, Fill = b };
            Canvas.SetLeft(q, x); Canvas.SetTop(q, y); return q;
        }
        static ControlTemplate Shape(double radius)
        {
            FrameworkElementFactory b = new FrameworkElementFactory(typeof(Border));
            b.SetValue(Border.CornerRadiusProperty, new CornerRadius(radius));
            foreach (DependencyProperty d in new[] { Control.BackgroundProperty, Control.BorderBrushProperty, Control.BorderThicknessProperty, Control.PaddingProperty })
                b.SetValue(d == Control.PaddingProperty ? Border.PaddingProperty : d == Control.BackgroundProperty ? Border.BackgroundProperty : d == Control.BorderBrushProperty ? Border.BorderBrushProperty : Border.BorderThicknessProperty, new TemplateBindingExtension(d));
            FrameworkElementFactory c = new FrameworkElementFactory(typeof(ContentPresenter));
            c.SetValue(FrameworkElement.HorizontalAlignmentProperty, HorizontalAlignment.Center);
            c.SetValue(FrameworkElement.VerticalAlignmentProperty, VerticalAlignment.Center);
            b.AppendChild(c);
            return new ControlTemplate(typeof(Button)) { VisualTree = b };
        }
        static void Hover(Button b, Brush normal, Brush over)
        {
            b.Background = normal;
            b.MouseEnter += delegate { b.Background = over; };
            b.MouseLeave += delegate { b.Background = normal; };
        }
        static Button Pill(string s, bool primary, RoutedEventHandler click)
        {
            Button b = new Button { Content = s, Height = 43, Padding = new Thickness(22, 0, 22, 0), Margin = new Thickness(0, 0, 12, 0), Template = Shape(21), Cursor = Cursors.Hand, IsDefault = primary,
                Foreground = primary ? Brushes.Black : Brushes.White, FontWeight = primary ? FontWeights.SemiBold : FontWeights.Normal, BorderBrush = Alpha(.22), BorderThickness = new Thickness(primary ? 0 : 1) };
            Hover(b, primary ? Brushes.White : Alpha(.13), primary ? new SolidColorBrush(Color.FromRgb(228, 228, 230)) : Alpha(.22));
            b.Click += click; return b;
        }
        static Button Corner(string path, double x)
        {
            Button b = new Button { Width = 44, Height = 38, Template = Shape(0), BorderThickness = new Thickness(0), Focusable = false,
                Content = new System.Windows.Shapes.Path { Data = Geometry.Parse(path), Stroke = Brushes.White, StrokeThickness = 1, Width = 11, Height = 11 } };
            Hover(b, Brushes.Transparent, Alpha(.12));
            Canvas.SetLeft(b, x); Canvas.SetTop(b, 0); return b;
        }
        static BitmapImage Picture(string name)
        {
            BitmapImage b = new BitmapImage();
            b.BeginInit(); b.StreamSource = Assembly.GetExecutingAssembly().GetManifestResourceStream(name); b.CacheOption = BitmapCacheOption.OnLoad; b.EndInit();
            return b;
        }
        [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int attr, ref int v, int size);
    }
}
