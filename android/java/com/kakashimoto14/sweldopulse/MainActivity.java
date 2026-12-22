package com.kakashimoto14.sweldopulse;

import android.Manifest;
import android.app.Activity;
import android.app.ActivityManager;
import android.app.KeyguardManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.ClipData;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.database.Cursor;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.drawable.Icon;
import android.content.DialogInterface;
import android.graphics.Insets;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.hardware.fingerprint.FingerprintManager;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkInfo;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Environment;
import android.os.SystemClock;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.window.OnBackInvokedCallback;
import android.window.OnBackInvokedDispatcher;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.json.JSONObject;

public class MainActivity extends Activity {
    static final String HOST = "appassets.sweldopulse.local";
    static final String UPD_PREFS = "sweldopulse_upd_prefs";
    static final String POST_NOTIF_PERM = "android.permission.POST_NOTIFICATIONS";
    static final int REQ_STORAGE = 7;
    static final int REQ_NOTIF = 8;
    static final int REQ_FILE_CHOOSER = 9;
    static final int REQ_BACKUP_PICK = 10;
    static final int REQ_DEVICE_AUTH = 11;
    static final int NOTIF_UPDATE_ID = 2002;

    FrameLayout rootContainer;
    WebView web;
    CancellationSignal fpCancel;
    OnBackInvokedCallback backCallback;
    ValueCallback<Uri[]> filePathCallback;
    int notifId = 1;
    static long lastRenderGoneAt = 0L;

    volatile boolean updBusy = false;
    volatile boolean updCancelled = false;
    volatile String updState = "idle";
    volatile String updVersion = "";
    volatile int updProgress = 0;
    volatile long updDownloaded = 0;
    volatile long updTotal = 0;
    volatile String updError = "";
    volatile boolean pendingInstallAfterPerm = false;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        cleanupStaleUpdate();
        cleanupStaleShares();
        setupAppShortcuts();
        rootContainer = new FrameLayout(this);
        rootContainer.setBackgroundColor(0xFF0B0D12);
        web = new WebView(this);
        web.setBackgroundColor(0xFF0B0D12);
        rootContainer.addView(web, new FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.MATCH_PARENT
        ));
        if (Build.VERSION.SDK_INT >= 30) {
            try { getWindow().setDecorFitsSystemWindows(false); } catch (Throwable ignored) { }
            rootContainer.setOnApplyWindowInsetsListener(new View.OnApplyWindowInsetsListener() {
                @Override
                public WindowInsets onApplyWindowInsets(View v, WindowInsets insets) {
                    Insets sys = insets.getInsets(WindowInsets.Type.systemBars());
                    Insets ime = insets.getInsets(WindowInsets.Type.ime());
                    v.setPadding(sys.left, sys.top, sys.right, Math.max(sys.bottom, ime.bottom));
                    return WindowInsets.CONSUMED;
                }
            });
        }
        setContentView(rootContainer);
        if (Build.VERSION.SDK_INT >= 33) {
            backCallback = new OnBackInvokedCallback() {
                @Override
                public void onBackInvoked() {
                    handleBackNavigation();
                }
            };
            try {
                getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, backCallback
                );
            } catch (Throwable ignored) { }
        }
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(true);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        web.addJavascriptInterface(new Bridge(), "AndroidBridge");
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) {
                    try { filePathCallback.onReceiveValue(null); } catch (Throwable ignored) {}
                    filePathCallback = null;
                }
                filePathCallback = callback;
                try {
                    Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                    i.addCategory(Intent.CATEGORY_OPENABLE);
                    i.setType("*/*");
                    startActivityForResult(Intent.createChooser(i, "Choose file"), REQ_FILE_CHOOSER);
                    return true;
                } catch (Throwable t) {
                    if (filePathCallback != null) {
                        try { filePathCallback.onReceiveValue(null); } catch (Throwable ignored) {}
                        filePathCallback = null;
                    }
                    return false;
                }
            }
        });
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String p = u.getPath();
                if (p == null || p.equals("/") || p.length() == 0) p = "/index.html";
                try {
                    InputStream in = getAssets().open(p.substring(1));
                    return new WebResourceResponse(mime(p), "UTF-8", in);
                } catch (Exception e) {
                    return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found", null, null);
                }
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return external(Uri.parse(url));
            }
            // Android can stop the web view's own process (low memory, or a crash). Without this the whole app closes.
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
                recoverFromRenderGone(v);
                return true;
            }
        });
        String hash = "";
        if (getIntent() != null) {
            String tab = getIntent().getStringExtra("open_tab");
            if (getIntent().getBooleanExtra("open_update_install", false)) hash = "#install-update";
            else if (getIntent().getBooleanExtra("open_log_shift", false)) hash = "#log-shift";
            else if (tab != null && tab.length() > 0) hash = "#" + tab;
        }
        web.loadUrl("https://" + HOST + "/index.html" + hash);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        if (intent == null) return;
        String tab = intent.getStringExtra("open_tab");
        if (intent.getBooleanExtra("open_update_install", false)) {
            js("window.onUpdateNotifTap&&onUpdateNotifTap()");
        } else if (intent.getBooleanExtra("open_log_shift", false)) {
            js("window.onReminderTap&&onReminderTap()");
        } else if (tab != null && tab.length() > 0) {
            js("window.onShortcutTab&&onShortcutTab(" + jsStr(tab) + ")");
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (pendingInstallAfterPerm) {
            pendingInstallAfterPerm = false;
            boolean ok = canInstallPackages();
            js("window.onInstallPermResult&&onInstallPermResult(" + ok + ")");
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQ_NOTIF) {
            boolean granted = grantResults != null && grantResults.length > 0 && grantResults[0] == PackageManager.PERMISSION_GRANTED;
            js("window.onNotifPermission&&onNotifPermission(" + granted + ")");
        }
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == REQ_FILE_CHOOSER) {
            ValueCallback<Uri[]> cb = filePathCallback;
            filePathCallback = null;
            if (cb != null) {
                Uri[] res = null;
                if (resultCode == Activity.RESULT_OK && data != null && data.getData() != null) {
                    res = new Uri[]{ data.getData() };
                }
                try { cb.onReceiveValue(res); } catch (Throwable ignored) {}
            }
            return;
        }
        if (requestCode == REQ_DEVICE_AUTH) {
            boolean ok = (resultCode == Activity.RESULT_OK);
            js("window.onDeviceAuth&&onDeviceAuth(" + ok + ")");
            return;
        }
        if (requestCode == REQ_BACKUP_PICK) {
            if (resultCode != Activity.RESULT_OK || data == null || data.getData() == null) {
                return;
            }
            final Uri uri = data.getData();
            new Thread(new Runnable() {
                @Override
                public void run() {
                    InputStream is = null;
                    try {
                        is = getContentResolver().openInputStream(uri);
                        if (is == null) {
                            js("window.onBackupFileError&&onBackupFileError(" + jsStr("Could not open selected file.") + ")");
                            return;
                        }
                        ByteArrayOutputStream bos = new ByteArrayOutputStream();
                        byte[] buf = new byte[8192];
                        int n;
                        long total = 0L;
                        while ((n = is.read(buf)) != -1) {
                            total += n;
                            if (total > 5242880L) {
                                js("window.onBackupFileError&&onBackupFileError(" + jsStr("Selected file is too large (max 5 MB).") + ")");
                                return;
                            }
                            bos.write(buf, 0, n);
                        }
                        String text = bos.toString("UTF-8");
                        js("window.onBackupFilePicked&&onBackupFilePicked(" + jsStr(text) + ")");
                    } catch (Throwable t) {
                        js("window.onBackupFileError&&onBackupFileError(" + jsStr("Could not read selected file.") + ")");
                    } finally {
                        if (is != null) try { is.close(); } catch (Throwable ignored) {}
                    }
                }
            }).start();
        }
    }

    static final String AUTO_BK_INTERNAL = "SweldoPulse-auto-backup.json";
    static final String LEGACY_PUBLIC_BK = "SweldoPulse-auto-backup.json";
    static final String PUBLIC_BK = "SweldoPulse-backup-encrypted.spbackup";

    static String readStream(InputStream is) throws java.io.IOException {
        try {
            ByteArrayOutputStream bos = new ByteArrayOutputStream();
            byte[] buf = new byte[8192];
            int n;
            while ((n = is.read(buf)) != -1) bos.write(buf, 0, n);
            return bos.toString("UTF-8");
        } finally {
            try { is.close(); } catch (Throwable ignored) { }
        }
    }

    File legacyPublicFile(String name) {
        File dir = getExternalFilesDir(Environment.DIRECTORY_DOCUMENTS);
        return dir == null ? null : new File(dir, name);
    }

    Uri findPublicDoc(String name) {
        if (Build.VERSION.SDK_INT < 29) {
            File f = legacyPublicFile(name);
            return (f != null && f.isFile()) ? Uri.fromFile(f) : null;
        }
        Cursor cur = null;
        try {
            Uri filesUri = MediaStore.Files.getContentUri("external");
            cur = getContentResolver().query(filesUri, new String[]{"_id"},
                "_display_name=? AND relative_path LIKE ?", new String[]{name, "Documents/SweldoPulse%"}, null);
            if (cur != null && cur.moveToFirst()) return Uri.withAppendedPath(filesUri, String.valueOf(cur.getLong(0)));
        } catch (Throwable ignored) {
        } finally {
            if (cur != null) try { cur.close(); } catch (Throwable ignored) { }
        }
        return null;
    }

    String readPublicDoc(String name) {
        try {
            if (Build.VERSION.SDK_INT < 29) {
                File f = legacyPublicFile(name);
                return (f != null && f.isFile()) ? readStream(new FileInputStream(f)) : null;
            }
            Uri u = findPublicDoc(name);
            if (u == null) return null;
            InputStream is = getContentResolver().openInputStream(u);
            return is == null ? null : readStream(is);
        } catch (Throwable t) {
            return null;
        }
    }

    boolean writePublicDoc(String name, String mime, byte[] data) {
        if (Build.VERSION.SDK_INT < 29) {
            try {
                File f = legacyPublicFile(name);
                if (f == null) return false;
                File dir = f.getParentFile();
                if (dir != null && !dir.exists()) dir.mkdirs();
                FileOutputStream fos = new FileOutputStream(f);
                fos.write(data);
                fos.flush();
                fos.close();
                return true;
            } catch (Throwable t) {
                return false;
            }
        }
        ContentResolver cr = getContentResolver();
        OutputStream os = null;
        try {
            Uri existing = findPublicDoc(name);
            if (existing != null) {
                os = cr.openOutputStream(existing, "wt");
                if (os == null) return false;
                os.write(data);
                os.flush();
                return true;
            }
            ContentValues cv = new ContentValues();
            cv.put("_display_name", name);
            cv.put("mime_type", mime);
            cv.put("relative_path", "Documents/SweldoPulse");
            cv.put("is_pending", 1);
            Uri uri = cr.insert(MediaStore.Files.getContentUri("external"), cv);
            if (uri == null) return false;
            os = cr.openOutputStream(uri);
            boolean ok = false;
            if (os != null) {
                os.write(data);
                os.flush();
                ok = true;
            }
            ContentValues done = new ContentValues();
            done.put("is_pending", 0);
            cr.update(uri, done, null, null);
            return ok;
        } catch (Throwable t) {
            return false;
        } finally {
            if (os != null) try { os.close(); } catch (Throwable ignored) { }
        }
    }

    boolean deletePublicDoc(String name) {
        try {
            if (Build.VERSION.SDK_INT < 29) {
                File f = legacyPublicFile(name);
                return f != null && f.isFile() && f.delete();
            }
            Uri u = findPublicDoc(name);
            return u != null && getContentResolver().delete(u, null, null) > 0;
        } catch (Throwable t) {
            // Files created by a previous install are not ours to delete on Android 11+.
            return false;
        }
    }

    boolean external(Uri u) {
        if (u == null) return true;
        if (HOST.equals(u.getHost())) return false;
        String scheme = u.getScheme();
        if (!"https".equalsIgnoreCase(scheme) && !"http".equalsIgnoreCase(scheme)) {
            return true;
        }
        try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
        return true;
    }

    static boolean isAllowedUpdateHost(String host) {
        if (host == null || host.length() == 0) return false;
        String h = host.toLowerCase();
        return "github.com".equals(h)
            || h.endsWith(".github.com")
            || "githubusercontent.com".equals(h)
            || h.endsWith(".githubusercontent.com");
    }

    void cleanupStaleShares() {
        try {
            File dir = new File(getCacheDir(), "shares");
            if (!dir.isDirectory()) return;
            File[] files = dir.listFiles();
            if (files == null) return;
            long cutoff = System.currentTimeMillis() - 86400000L;
            for (int i = 0; i < files.length; i++) {
                File f = files[i];
                if (f != null && f.isFile() && f.lastModified() < cutoff) {
                    f.delete();
                }
            }
        } catch (Throwable ignored) { }
    }

    static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    // The dead WebView can't be reused: drop it and rebuild the screen. Records are safe in on-device storage.
    void recoverFromRenderGone(WebView dead) {
        if (dead != web) return;
        web = null;
        if (rootContainer != null) rootContainer.removeView(dead);
        try { dead.destroy(); } catch (Throwable ignored) { }
        long now = SystemClock.elapsedRealtime();
        boolean again = lastRenderGoneAt > 0L && now - lastRenderGoneAt < 10000L;
        lastRenderGoneAt = now;
        if (isFinishing()) return;
        if (again) finish(); // Still failing right after a rebuild: close cleanly instead of looping.
        else recreate();
    }

    void js(final String code) {
        runOnUiThread(new Runnable() { public void run() { if (web != null) web.evaluateJavascript(code, null); } });
    }

    static String jsStr(String s) {
        return JSONObject.quote(s == null ? "" : s);
    }

    @SuppressWarnings("deprecation")
    long getInstalledVersionCode() {
        try {
            PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
            if (pi == null) return 0L;
            if (Build.VERSION.SDK_INT >= 28) return pi.getLongVersionCode();
            return pi.versionCode;
        } catch (Throwable t) {
            return 0L;
        }
    }

    boolean canInstallPackages() {
        if (Build.VERSION.SDK_INT < 26) return true;
        try {
            PackageManager pm = getPackageManager();
            Object res = pm.getClass().getMethod("canRequestPackageInstalls").invoke(pm);
            return res instanceof Boolean && ((Boolean) res).booleanValue();
        } catch (Throwable t) {
            return true;
        }
    }

    File updateDir() {
        File d = new File(getCacheDir(), "updates");
        if (!d.exists()) d.mkdirs();
        return d;
    }

    File updateApkFile() {
        return new File(updateDir(), "update.apk");
    }

    @SuppressWarnings("deprecation")
    Signature[] extractSignatures(PackageInfo pi) {
        if (pi == null) return null;
        if (Build.VERSION.SDK_INT >= 28 && pi.signingInfo != null) {
            Signature[] arr = pi.signingInfo.getApkContentsSigners();
            if (arr != null && arr.length > 0) return arr;
        }
        return pi.signatures;
    }

    String verifyApkFile(File f) {
        if (f == null || !f.isFile() || f.length() < 65536L) {
            return "Downloaded APK is incomplete or too small.";
        }
        // Layer 1: ZIP/APK magic bytes (PK 0x03 0x04)
        FileInputStream fis = null;
        try {
            fis = new FileInputStream(f);
            byte[] hdr = new byte[4];
            if (fis.read(hdr) != 4 || hdr[0] != 0x50 || hdr[1] != 0x4B || hdr[2] != 0x03 || hdr[3] != 0x04) {
                return "Downloaded file is not a valid APK archive.";
            }
        } catch (Throwable t) {
            return "Could not read downloaded APK.";
        } finally {
            if (fis != null) try { fis.close(); } catch (Throwable ignored) {}
        }
        // Layer 2: Android PackageManager parser + signing certificate match pre-check
        try {
            int sigFlags = Build.VERSION.SDK_INT >= 28 ? PackageManager.GET_SIGNING_CERTIFICATES : PackageManager.GET_SIGNATURES;
            PackageInfo info = getPackageManager().getPackageArchiveInfo(f.getAbsolutePath(), sigFlags);
            if (info == null && sigFlags != PackageManager.GET_SIGNATURES) {
                info = getPackageManager().getPackageArchiveInfo(f.getAbsolutePath(), PackageManager.GET_SIGNATURES);
            }
            if (info == null) {
                return "APK failed Android package verification (corrupted download).";
            }
            if (!getPackageName().equals(info.packageName)) {
                return "APK package ID does not match SweldoPulse.";
            }
            long installed = getInstalledVersionCode();
            long apkCode = Build.VERSION.SDK_INT >= 28 ? info.getLongVersionCode() : info.versionCode;
            if (installed > 0L && apkCode <= installed) {
                return "Downloaded APK (code " + apkCode + ") is not newer than installed app.";
            }
            PackageInfo instInfo = getPackageManager().getPackageInfo(getPackageName(), sigFlags);
            if (instInfo == null && sigFlags != PackageManager.GET_SIGNATURES) {
                instInfo = getPackageManager().getPackageInfo(getPackageName(), PackageManager.GET_SIGNATURES);
            }
            Signature[] instSigs = extractSignatures(instInfo);
            Signature[] apkSigs = extractSignatures(info);
            if (instSigs != null && instSigs.length > 0 && apkSigs != null && apkSigs.length > 0) {
                boolean matched = false;
                for (int i = 0; i < instSigs.length; i++) {
                    byte[] a = instSigs[i].toByteArray();
                    for (int j = 0; j < apkSigs.length; j++) {
                        if (Arrays.equals(a, apkSigs[j].toByteArray())) {
                            matched = true;
                            break;
                        }
                    }
                    if (matched) break;
                }
                if (!matched) {
                    return "APK signing certificate does not match installed SweldoPulse.";
                }
            }
        } catch (Throwable t) {
            return "Android could not parse the downloaded APK.";
        }
        return null;
    }

    void setupAppShortcuts() {
        if (Build.VERSION.SDK_INT < 25) return;
        try {
            Class<?> smClass = Class.forName("android.content.pm.ShortcutManager");
            Object sm = getSystemService(smClass);
            if (sm == null) return;
            Class<?> builderClass = Class.forName("android.content.pm.ShortcutInfo$Builder");
            List<Object> list = new ArrayList<Object>();
            Icon icon = Icon.createWithResource(this, R.mipmap.ic_launcher);

            Intent i1 = new Intent(this, MainActivity.class);
            i1.setAction("com.kakashimoto14.sweldopulse.SHORTCUT_LOG");
            i1.putExtra("open_log_shift", true);
            Object b1 = builderClass.getConstructor(Context.class, String.class).newInstance(this, "log_shift");
            builderClass.getMethod("setShortLabel", CharSequence.class).invoke(b1, "Log shift");
            builderClass.getMethod("setLongLabel", CharSequence.class).invoke(b1, "Log a new shift");
            builderClass.getMethod("setIcon", Icon.class).invoke(b1, icon);
            builderClass.getMethod("setIntent", Intent.class).invoke(b1, i1);
            list.add(builderClass.getMethod("build").invoke(b1));

            Intent i2 = new Intent(this, MainActivity.class);
            i2.setAction("com.kakashimoto14.sweldopulse.SHORTCUT_PAYSLIP");
            i2.putExtra("open_tab", "deductions");
            Object b2 = builderClass.getConstructor(Context.class, String.class).newInstance(this, "payslip");
            builderClass.getMethod("setShortLabel", CharSequence.class).invoke(b2, "Payslip");
            builderClass.getMethod("setLongLabel", CharSequence.class).invoke(b2, "Open cutoff payslip");
            builderClass.getMethod("setIcon", Icon.class).invoke(b2, icon);
            builderClass.getMethod("setIntent", Intent.class).invoke(b2, i2);
            list.add(builderClass.getMethod("build").invoke(b2));

            Intent i3 = new Intent(this, MainActivity.class);
            i3.setAction("com.kakashimoto14.sweldopulse.SHORTCUT_INSIGHTS");
            i3.putExtra("open_tab", "insights");
            Object b3 = builderClass.getConstructor(Context.class, String.class).newInstance(this, "insights");
            builderClass.getMethod("setShortLabel", CharSequence.class).invoke(b3, "Insights");
            builderClass.getMethod("setLongLabel", CharSequence.class).invoke(b3, "Yearly insights & ledger");
            builderClass.getMethod("setIcon", Icon.class).invoke(b3, icon);
            builderClass.getMethod("setIntent", Intent.class).invoke(b3, i3);
            list.add(builderClass.getMethod("build").invoke(b3));

            smClass.getMethod("setDynamicShortcuts", List.class).invoke(sm, list);
        } catch (Throwable t) { }
    }

    void cleanupStaleUpdate() {
        try {
            File tmp = new File(updateDir(), "update.apk.tmp");
            if (tmp.exists()) tmp.delete();
            File apk = updateApkFile();
            SharedPreferences sp = getSharedPreferences(UPD_PREFS, Context.MODE_PRIVATE);
            if (apk.exists()) {
                String err = verifyApkFile(apk);
                if (err != null) {
                    apk.delete();
                    sp.edit().clear().apply();
                    updState = "idle";
                    updVersion = "";
                } else {
                    updState = "ready";
                    updVersion = sp.getString("version", "");
                    updDownloaded = apk.length();
                    updTotal = apk.length();
                    updProgress = 100;
                }
            } else {
                sp.edit().clear().apply();
            }
        } catch (Throwable t) { }
    }

    void postUpdateNotification(String version) {
        try {
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(POST_NOTIF_PERM) != PackageManager.PERMISSION_GRANTED) {
                return;
            }
            NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
            if (nm == null) return;
            Notification.Builder nb = new Notification.Builder(MainActivity.this);
            if (Build.VERSION.SDK_INT >= 26) {
                Class<?> cc = Class.forName("android.app.NotificationChannel");
                Object ch = cc.getConstructor(String.class, CharSequence.class, int.class).newInstance("updates", "App updates", 3);
                nm.getClass().getMethod("createNotificationChannel", cc).invoke(nm, ch);
                nb.getClass().getMethod("setChannelId", String.class).invoke(nb, "updates");
            }
            Intent launch = new Intent(MainActivity.this, MainActivity.class);
            launch.putExtra("open_update_install", true);
            launch.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
            PendingIntent pi = PendingIntent.getActivity(MainActivity.this, 3, launch, flags);
            String vLabel = (version != null && version.length() > 0) ? (version.startsWith("v") ? version : "v" + version) : "Update";
            nb.setSmallIcon(R.drawable.ic_stat_pulse)
              .setColor(0xFF4F46E5)
              .setContentTitle("SweldoPulse " + vLabel + " ready")
              .setContentText("Verified and downloaded \u2014 tap to install now.")
              .setContentIntent(pi)
              .setAutoCancel(true);
            nm.notify(NOTIF_UPDATE_ID, nb.build());
        } catch (Throwable t) { }
    }

    void failUpdate(File tmp, String reason) {
        try { if (tmp != null && tmp.exists()) tmp.delete(); } catch (Throwable ignored) {}
        updState = updCancelled ? "idle" : "error";
        updError = updCancelled ? "" : reason;
        updBusy = false;
        if (updCancelled) {
            js("window.onUpdateCancelled&&onUpdateCancelled()");
        } else {
            js("window.onUpdateError&&onUpdateError(" + jsStr(reason) + ")");
        }
    }

    void runDownloadThread(final String urlStr, final String version, final long expectedSize, final boolean autoNotify) {
        new Thread(new Runnable() {
            @Override
            public void run() {
                File dir = updateDir();
                File tmp = new File(dir, "update.apk.tmp");
                File finalApk = updateApkFile();
                HttpURLConnection conn = null;
                InputStream in = null;
                FileOutputStream out = null;
                try {
                    if (tmp.exists()) tmp.delete();
                    String curUrl = urlStr;
                    int hops = 0;
                    while (hops < 8) {
                        if (updCancelled) { failUpdate(tmp, "Cancelled"); return; }
                        URL u = new URL(curUrl);
                        if (!"https".equalsIgnoreCase(u.getProtocol())) {
                            failUpdate(tmp, "Blocked non-HTTPS update URL.");
                            return;
                        }
                        if (!isAllowedUpdateHost(u.getHost())) {
                            failUpdate(tmp, "Blocked untrusted update host: " + u.getHost());
                            return;
                        }
                        conn = (HttpURLConnection) u.openConnection();
                        conn.setInstanceFollowRedirects(false);
                        conn.setConnectTimeout(15000);
                        conn.setReadTimeout(30000);
                        conn.setRequestProperty("User-Agent", "SweldoPulse-Android");
                        conn.setRequestProperty("Accept", "application/octet-stream, application/vnd.android.package-archive, */*");
                        int code = conn.getResponseCode();
                        if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                            String loc = conn.getHeaderField("Location");
                            conn.disconnect();
                            conn = null;
                            if (loc == null || loc.length() == 0) {
                                failUpdate(tmp, "Broken redirect from GitHub.");
                                return;
                            }
                            curUrl = new URL(u, loc).toString();
                            hops++;
                            continue;
                        }
                        if (code != 200) {
                            failUpdate(tmp, "Download failed (HTTP " + code + ").");
                            return;
                        }
                        break;
                    }
                    if (conn == null) {
                        failUpdate(tmp, "Too many redirects while downloading update.");
                        return;
                    }
                    String ct = conn.getContentType();
                    if (ct != null && ct.toLowerCase().contains("text/html")) {
                        failUpdate(tmp, "Update link returned a web page instead of an APK file.");
                        return;
                    }
                    long contentLen = conn.getContentLength();
                    long total = expectedSize > 0 ? expectedSize : (contentLen > 0 ? contentLen : 0);
                    updTotal = total;
                    in = new BufferedInputStream(conn.getInputStream(), 16384);
                    out = new FileOutputStream(tmp);
                    byte[] buf = new byte[16384];
                    long written = 0;
                    int n;
                    int lastPct = -1;
                    long lastEmit = 0;
                    while ((n = in.read(buf)) != -1) {
                        if (updCancelled) { failUpdate(tmp, "Cancelled"); return; }
                        out.write(buf, 0, n);
                        written += n;
                        updDownloaded = written;
                        int pct = total > 0 ? (int) Math.min(99, (written * 100L) / total) : 0;
                        long now = System.currentTimeMillis();
                        if (pct != lastPct && (now - lastEmit >= 140 || pct - lastPct >= 3)) {
                            lastPct = pct;
                            lastEmit = now;
                            updProgress = pct;
                            js("window.onUpdateProgress&&onUpdateProgress(" + pct + "," + written + "," + total + ")");
                        }
                    }
                    out.flush();
                    out.close(); out = null;
                    in.close(); in = null;
                    conn.disconnect(); conn = null;

                    if (updCancelled) { failUpdate(tmp, "Cancelled"); return; }

                    // Exact size verification against GitHub asset size and HTTP Content-Length
                    if (expectedSize > 0 && written != expectedSize) {
                        failUpdate(tmp, "Download was cut short (" + written + " / " + expectedSize + " bytes). Tap to retry.");
                        return;
                    }
                    if (contentLen > 0 && written != contentLen) {
                        failUpdate(tmp, "Incomplete download (" + written + " / " + contentLen + " bytes). Tap to retry.");
                        return;
                    }

                    // ZIP header + Android PackageManager parser pre-check
                    String verifyErr = verifyApkFile(tmp);
                    if (verifyErr != null) {
                        failUpdate(tmp, verifyErr);
                        return;
                    }

                    // Atomic promotion to update.apk
                    if (finalApk.exists()) finalApk.delete();
                    if (!tmp.renameTo(finalApk)) {
                        failUpdate(tmp, "Could not finalize downloaded APK in cache.");
                        return;
                    }

                    SharedPreferences sp = getSharedPreferences(UPD_PREFS, Context.MODE_PRIVATE);
                    sp.edit().putString("version", version).putLong("size", written).apply();

                    updProgress = 100;
                    updDownloaded = written;
                    updTotal = written;
                    updVersion = version;
                    updState = "ready";
                    updError = "";
                    updBusy = false;

                    js("window.onUpdateReady&&onUpdateReady(" + jsStr(version) + "," + written + ")");
                    if (autoNotify) {
                        postUpdateNotification(version);
                    }
                } catch (Throwable t) {
                    String msg = t.getMessage();
                    failUpdate(tmp, "Download interrupted" + (msg != null && msg.length() > 0 ? ": " + msg : "."));
                } finally {
                    if (out != null) try { out.close(); } catch (Throwable ignored) {}
                    if (in != null) try { in.close(); } catch (Throwable ignored) {}
                    if (conn != null) try { conn.disconnect(); } catch (Throwable ignored) {}
                }
            }
        }).start();
    }

    void handleBackNavigation() {
        if (web == null) { moveTaskToBack(true); return; }
        web.evaluateJavascript(
            "(function(){try{return window.handleAndroidBack?window.handleAndroidBack():false;}catch(e){return false;}})()",
            new ValueCallback<String>() {
                @Override
                public void onReceiveValue(String val) {
                    if (!"true".equals(val)) {
                        moveTaskToBack(true);
                    }
                }
            }
        );
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        handleBackNavigation();
    }

    @Override
    public void onTrimMemory(int level) {
        super.onTrimMemory(level);
        if (level >= TRIM_MEMORY_MODERATE && web != null) {
            try { web.clearCache(false); } catch (Throwable ignored) {}
        }
    }

    @Override
    protected void onDestroy() {
        if (Build.VERSION.SDK_INT >= 33 && backCallback != null) {
            try { getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backCallback); } catch (Throwable ignored) {}
            backCallback = null;
        }
        if (fpCancel != null) fpCancel.cancel();
        if (filePathCallback != null) { try { filePathCallback.onReceiveValue(null); } catch (Throwable ignored) {} filePathCallback = null; }
        super.onDestroy();
    }

    class Bridge {
        FingerprintManager fm() {
            try { return (FingerprintManager) getSystemService(Context.FINGERPRINT_SERVICE); } catch (Throwable t) { return null; }
        }

        @JavascriptInterface
        public void updateWidget(String netText, String badgeText, String metaText, String periodText) {
            SweldoWidgetProvider.saveAndRefresh(MainActivity.this, netText, badgeText, metaText, periodText);
        }

        @JavascriptInterface
        public void updateWidgetV2(String json) {
            SweldoWidgetProvider.saveJsonAndRefresh(MainActivity.this, json);
        }

        @JavascriptInterface
        public void setWidgetPinLocked(boolean locked) {
            SweldoWidgetProvider.setPinLocked(MainActivity.this, locked);
        }

        @JavascriptInterface
        public long getElapsedMs() {
            return SystemClock.elapsedRealtime();
        }

        @JavascriptInterface
        public boolean pickBackupFile() {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
                        i.addCategory(Intent.CATEGORY_OPENABLE);
                        i.setType("*/*");
                        startActivityForResult(Intent.createChooser(i, "Choose backup file"), REQ_BACKUP_PICK);
                    } catch (Throwable t) {
                        js("window.onBackupFileError&&onBackupFileError(" + jsStr("Could not open file picker.") + ")");
                    }
                }
            });
            return true;
        }

        @JavascriptInterface
        public boolean saveAutoBackup(String json) {
            // Private rolling copy only (app-internal storage, invisible to other apps and USB).
            if (json == null || json.length() < 10) return false;
            try {
                byte[] data = json.getBytes("UTF-8");
                File f = new File(getFilesDir(), AUTO_BK_INTERNAL);
                FileOutputStream fos = new FileOutputStream(f);
                fos.write(data);
                fos.flush();
                fos.close();
                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean savePublicBackup(String encryptedEnvelope) {
            // Public Documents copy survives uninstall, so it is ONLY accepted when already encrypted.
            if (encryptedEnvelope == null || encryptedEnvelope.length() < 40) return false;
            try {
                JSONObject env = new JSONObject(encryptedEnvelope);
                if (!env.optBoolean("encrypted", false) || env.optString("data", "").length() == 0) return false;
                byte[] data = encryptedEnvelope.getBytes("UTF-8");
                deletePublicDoc(LEGACY_PUBLIC_BK);
                return writePublicDoc(PUBLIC_BK, "application/octet-stream", data);
            } catch (Throwable t) {
                return false;
            }
        }

        @JavascriptInterface
        public boolean deletePublicBackup() {
            boolean a = deletePublicDoc(LEGACY_PUBLIC_BK);
            boolean b = deletePublicDoc(PUBLIC_BK);
            return a || b;
        }

        @JavascriptInterface
        public boolean hasLegacyPlainBackup() {
            return findPublicDoc(LEGACY_PUBLIC_BK) != null;
        }

        @JavascriptInterface
        public boolean deleteAutoBackup() {
            boolean ok = false;
            try {
                File f = new File(getFilesDir(), AUTO_BK_INTERNAL);
                ok = !f.exists() || f.delete();
            } catch (Throwable ignored) { }
            deletePublicDoc(LEGACY_PUBLIC_BK);
            return ok;
        }

        @JavascriptInterface
        public String readAutoBackup() {
            try {
                File f = new File(getFilesDir(), AUTO_BK_INTERNAL);
                if (f.isFile() && f.length() > 10) return readStream(new FileInputStream(f));
            } catch (Throwable ignored) { }
            String enc = readPublicDoc(PUBLIC_BK);
            if (enc != null && enc.length() > 10) return enc;
            return "";
        }

        @JavascriptInterface
        public boolean isLowRamDevice() {
            try {
                ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                if (am == null) return false;
                if (am.isLowRamDevice()) return true;
                ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
                am.getMemoryInfo(mi);
                return mi.totalMem > 0L && mi.totalMem <= 4500000000L;
            } catch (Throwable t) {
                return false;
            }
        }

        @JavascriptInterface
        public void configureUpdateCheck(String repo, String curVer, boolean enabled) {
            ReminderReceiver.configureUpdateCheck(MainActivity.this, repo, curVer, enabled);
        }

        @JavascriptInterface
        public void notifyUpdateAvailable(String version, String body) {
            ReminderReceiver.notifyNewRelease(MainActivity.this, version, body);
        }

        @JavascriptInterface
        public int getVersionCode() {
            return (int) getInstalledVersionCode();
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public boolean isOnWifi() {
            try {
                ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
                if (cm == null) return true;
                if (Build.VERSION.SDK_INT >= 23) {
                    Network net = cm.getActiveNetwork();
                    if (net == null) return false;
                    NetworkCapabilities caps = cm.getNetworkCapabilities(net);
                    if (caps == null) return false;
                    if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                        || caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) return true;
                    return caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED);
                }
                NetworkInfo ni = cm.getActiveNetworkInfo();
                if (ni == null || !ni.isConnected()) return false;
                if (ni.getType() == ConnectivityManager.TYPE_WIFI) return true;
                return !cm.isActiveNetworkMetered();
            } catch (Throwable t) {
                return true;
            }
        }

        @JavascriptInterface
        public boolean hasNotifPermission() {
            if (Build.VERSION.SDK_INT < 33) return true;
            try {
                return checkSelfPermission(POST_NOTIF_PERM) == PackageManager.PERMISSION_GRANTED;
            } catch (Throwable t) {
                return true;
            }
        }

        @JavascriptInterface
        public void requestNotifPermission() {
            runOnUiThread(new Runnable() {
                public void run() {
                    if (Build.VERSION.SDK_INT < 33) {
                        js("window.onNotifPermission&&onNotifPermission(true)");
                        return;
                    }
                    try {
                        if (checkSelfPermission(POST_NOTIF_PERM) == PackageManager.PERMISSION_GRANTED) {
                            js("window.onNotifPermission&&onNotifPermission(true)");
                        } else {
                            requestPermissions(new String[]{POST_NOTIF_PERM}, REQ_NOTIF);
                        }
                    } catch (Throwable t) {
                        js("window.onNotifPermission&&onNotifPermission(false)");
                    }
                }
            });
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void setSystemBars(final String bgHex, final boolean darkTheme) {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        int color = Color.parseColor(bgHex);
                        if (rootContainer != null) rootContainer.setBackgroundColor(color);
                        if (web != null) web.setBackgroundColor(color);
                        Window w = getWindow();
                        if (Build.VERSION.SDK_INT >= 30) {
                            WindowInsetsController ctrl = w.getInsetsController();
                            if (ctrl != null) {
                                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                                         | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                                ctrl.setSystemBarsAppearance(darkTheme ? 0 : mask, mask);
                            }
                            if (Build.VERSION.SDK_INT < 35) {
                                w.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
                                w.setStatusBarColor(color);
                                w.setNavigationBarColor(color);
                            }
                        } else {
                            w.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
                            w.setStatusBarColor(color);
                            w.setNavigationBarColor(color);
                            View decor = w.getDecorView();
                            int flags = decor.getSystemUiVisibility();
                            if (darkTheme) {
                                flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                                if (Build.VERSION.SDK_INT >= 26) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                            } else {
                                flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                                if (Build.VERSION.SDK_INT >= 26) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
                            }
                            decor.setSystemUiVisibility(flags);
                        }
                    } catch (Throwable t) { }
                }
            });
        }

        @JavascriptInterface
        public String getUpdateStatus() {
            try {
                if ("ready".equals(updState) && verifyApkFile(updateApkFile()) != null) {
                    cleanupStaleUpdate();
                }
                JSONObject o = new JSONObject();
                o.put("state", updState);
                o.put("version", updVersion);
                o.put("progress", updProgress);
                o.put("downloaded", updDownloaded);
                o.put("total", updTotal);
                o.put("error", updError);
                o.put("canInstall", canInstallPackages());
                return o.toString();
            } catch (Throwable t) {
                return "{\"state\":\"idle\"}";
            }
        }

        @JavascriptInterface
        public boolean downloadUpdate(String url, String version, long expectedSize, boolean autoNotify) {
            if (url == null || !url.startsWith("https://")) return false;
            try {
                if (!isAllowedUpdateHost(new URL(url).getHost())) return false;
            } catch (Throwable t) { return false; }
            if (updBusy) return true;
            // Already downloaded & verified this exact version?
            if ("ready".equals(updState) && version != null && version.equals(updVersion) && verifyApkFile(updateApkFile()) == null) {
                js("window.onUpdateReady&&onUpdateReady(" + jsStr(version) + "," + updateApkFile().length() + ")");
                return true;
            }
            updBusy = true;
            updCancelled = false;
            updState = "downloading";
            updVersion = version == null ? "" : version;
            updProgress = 0;
            updDownloaded = 0;
            updTotal = expectedSize > 0 ? expectedSize : 0;
            updError = "";
            runDownloadThread(url, updVersion, expectedSize, autoNotify);
            return true;
        }

        @JavascriptInterface
        public void cancelUpdate() {
            updCancelled = true;
        }

        @JavascriptInterface
        public void clearDownloadedUpdate() {
            updCancelled = true;
            try {
                File apk = updateApkFile();
                if (apk.exists()) apk.delete();
                File tmp = new File(updateDir(), "update.apk.tmp");
                if (tmp.exists()) tmp.delete();
                getSharedPreferences(UPD_PREFS, Context.MODE_PRIVATE).edit().clear().apply();
            } catch (Throwable t) { }
            updState = "idle";
            updVersion = "";
            updProgress = 0;
            updDownloaded = 0;
            updTotal = 0;
            updError = "";
        }

        @JavascriptInterface
        public String installDownloadedUpdate() {
            File apk = updateApkFile();
            String err = verifyApkFile(apk);
            if (err != null) {
                clearDownloadedUpdate();
                return "error:" + err;
            }
            if (!canInstallPackages()) {
                pendingInstallAfterPerm = true;
                runOnUiThread(new Runnable() {
                    public void run() {
                        try {
                            Intent i = new Intent("android.settings.MANAGE_UNKNOWN_APP_SOURCES", Uri.parse("package:" + getPackageName()));
                            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                            startActivity(i);
                        } catch (Throwable t) {
                            pendingInstallAfterPerm = false;
                        }
                    }
                });
                return "need_permission";
            }
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                        if (nm != null) nm.cancel(NOTIF_UPDATE_ID);
                        Uri apkUri = AppFileProvider.uriFor(MainActivity.this, "updates", "update.apk");
                        Intent intent = new Intent(Intent.ACTION_VIEW);
                        intent.setDataAndType(apkUri, "application/vnd.android.package-archive");
                        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
                        startActivity(intent);
                        if (web != null) {
                            web.postDelayed(new Runnable() {
                                public void run() { finish(); }
                            }, 350);
                        } else {
                            finish();
                        }
                    } catch (Throwable t) {
                        js("window.onUpdateError&&onUpdateError(" + jsStr("Could not launch Android installer.") + ")");
                    }
                }
            });
            return "started";
        }

        @JavascriptInterface
        public boolean openUrl(String url) {
            try {
                final Uri u = Uri.parse(url == null ? "" : url);
                if (!"https".equalsIgnoreCase(u.getScheme()) || u.getHost() == null) return false;
                runOnUiThread(new Runnable() {
                    public void run() { try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { } }
                });
                return true;
            } catch (Exception e) { return false; }
        }

        @JavascriptInterface
        public boolean shareText(final String text) {
            if (text == null || text.length() == 0 || text.length() > 2000) return false;
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        Intent send = new Intent(Intent.ACTION_SEND);
                        send.setType("text/plain");
                        send.putExtra(Intent.EXTRA_TEXT, text);
                        startActivity(Intent.createChooser(send, "Share SweldoPulse"));
                    } catch (Exception e) { }
                }
            });
            return true;
        }

        @JavascriptInterface
        public boolean shareFile(String fileName, String content, String mimeType) {
            try {
                String safe = (fileName == null ? "SweldoPulse-export.txt" : fileName).replaceAll("[^a-zA-Z0-9._-]", "_");
                if (safe.length() == 0 || safe.startsWith(".")) safe = "SweldoPulse-export.txt";
                File dir = new File(getCacheDir(), "shares");
                if (!dir.exists()) dir.mkdirs();
                File f = new File(dir, safe);
                FileOutputStream fos = new FileOutputStream(f);
                fos.write((content == null ? "" : content).getBytes("UTF-8"));
                fos.flush();
                fos.close();
                final Uri uri = AppFileProvider.uriFor(MainActivity.this, "shares", safe);
                final String type = (mimeType != null && mimeType.length() > 0) ? mimeType : "text/plain";
                final String title = safe;
                runOnUiThread(new Runnable() {
                    public void run() {
                        try {
                            Intent send = new Intent(Intent.ACTION_SEND);
                            send.setType(type);
                            send.putExtra(Intent.EXTRA_STREAM, uri);
                            send.putExtra(Intent.EXTRA_SUBJECT, title);
                            send.setClipData(ClipData.newRawUri(title, uri));
                            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            Intent chooser = Intent.createChooser(send, "Share " + title);
                            chooser.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                            startActivity(chooser);
                        } catch (Throwable t) { }
                    }
                });
                return true;
            } catch (Throwable t) {
                return false;
            }
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public boolean fpAvailable() {
            try {
                if (Build.VERSION.SDK_INT >= 30) {
                    BiometricManager bm = (BiometricManager) getSystemService(Context.BIOMETRIC_SERVICE);
                    if (bm != null) {
                        int r = bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK);
                        return r == BiometricManager.BIOMETRIC_SUCCESS;
                    }
                } else if (Build.VERSION.SDK_INT >= 29) {
                    BiometricManager bm = (BiometricManager) getSystemService(Context.BIOMETRIC_SERVICE);
                    if (bm != null) return bm.canAuthenticate() == BiometricManager.BIOMETRIC_SUCCESS;
                }
                FingerprintManager f = fm();
                return f != null && f.isHardwareDetected() && f.hasEnrolledFingerprints();
            } catch (Throwable t) { return false; }
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public void fpAuth() {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        if (fpCancel != null) fpCancel.cancel();
                        fpCancel = new CancellationSignal();
                        if (Build.VERSION.SDK_INT >= 28) {
                            BiometricPrompt.Builder b = new BiometricPrompt.Builder(MainActivity.this)
                                .setTitle("Unlock SweldoPulse")
                                .setSubtitle("Verify with biometrics")
                                .setNegativeButton("Use PIN", getMainExecutor(), new DialogInterface.OnClickListener() {
                                    @Override public void onClick(DialogInterface d, int w) {
                                        js("window.onFingerprint&&onFingerprint(false,'cancelled')");
                                    }
                                });
                            if (Build.VERSION.SDK_INT >= 30) {
                                b.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK);
                            }
                            b.build().authenticate(fpCancel, getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                                @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                                    js("window.onFingerprint&&onFingerprint(true,'')");
                                }
                                @Override public void onAuthenticationFailed() {
                                    js("window.onFingerprint&&onFingerprint(null,'')");
                                }
                                @Override public void onAuthenticationError(int code, CharSequence msg) {
                                    if (code != BiometricPrompt.BIOMETRIC_ERROR_CANCELED) {
                                        js("window.onFingerprint&&onFingerprint(false,'')");
                                    }
                                }
                            });
                            return;
                        }
                        FingerprintManager f = fm();
                        if (f == null) { js("window.onFingerprint&&onFingerprint(false,'unavailable')"); return; }
                        f.authenticate(null, fpCancel, 0, new FingerprintManager.AuthenticationCallback() {
                            @Override public void onAuthenticationSucceeded(FingerprintManager.AuthenticationResult r) { js("window.onFingerprint&&onFingerprint(true,'')"); }
                            @Override public void onAuthenticationFailed() { js("window.onFingerprint&&onFingerprint(null,'')"); }
                            @Override public void onAuthenticationError(int code, CharSequence msg) { if (code != 5) js("window.onFingerprint&&onFingerprint(false,'')"); }
                        }, null);
                    } catch (Throwable t) { js("window.onFingerprint&&onFingerprint(false,'')"); }
                }
            });
        }

        @JavascriptInterface
        public void fpCancel() {
            runOnUiThread(new Runnable() { public void run() { if (fpCancel != null) { fpCancel.cancel(); fpCancel = null; } } });
        }

        @JavascriptInterface
        public boolean deviceAuthAvailable() {
            try {
                if (Build.VERSION.SDK_INT >= 30) {
                    BiometricManager bm = (BiometricManager) getSystemService(Context.BIOMETRIC_SERVICE);
                    if (bm != null && bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL) == BiometricManager.BIOMETRIC_SUCCESS) {
                        return true;
                    }
                }
                KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
                return km != null && km.isKeyguardSecure();
            } catch (Throwable t) { return false; }
        }

        @JavascriptInterface
        @SuppressWarnings("deprecation")
        public boolean requestDeviceAuth(final String title, final String desc) {
            try {
                if (Build.VERSION.SDK_INT >= 30) {
                    BiometricManager bm = (BiometricManager) getSystemService(Context.BIOMETRIC_SERVICE);
                    if (bm != null && bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL) == BiometricManager.BIOMETRIC_SUCCESS) {
                        runOnUiThread(new Runnable() {
                            public void run() {
                                try {
                                    if (fpCancel != null) fpCancel.cancel();
                                    fpCancel = new CancellationSignal();
                                    BiometricPrompt bp = new BiometricPrompt.Builder(MainActivity.this)
                                        .setTitle(title == null ? "Verify screen lock" : title)
                                        .setSubtitle(desc == null ? "Confirm your screen lock to continue" : desc)
                                        .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_WEAK | BiometricManager.Authenticators.DEVICE_CREDENTIAL)
                                        .build();
                                    bp.authenticate(fpCancel, getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                                        @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                                            js("window.onDeviceAuth&&onDeviceAuth(true)");
                                        }
                                        @Override public void onAuthenticationError(int code, CharSequence msg) {
                                            js("window.onDeviceAuth&&onDeviceAuth(false)");
                                        }
                                    });
                                } catch (Throwable t) {
                                    js("window.onDeviceAuth&&onDeviceAuth(false)");
                                }
                            }
                        });
                        return true;
                    }
                }
                KeyguardManager km = (KeyguardManager) getSystemService(Context.KEYGUARD_SERVICE);
                if (km == null || !km.isKeyguardSecure()) return false;
                final Intent intent = km.createConfirmDeviceCredentialIntent(
                    title == null ? "Verify screen lock" : title,
                    desc == null ? "Confirm your screen lock to continue" : desc
                );
                if (intent == null) return false;
                runOnUiThread(new Runnable() {
                    public void run() {
                        try {
                            startActivityForResult(intent, REQ_DEVICE_AUTH);
                        } catch (Throwable t) {
                            js("window.onDeviceAuth&&onDeviceAuth(false)");
                        }
                    }
                });
                return true;
            } catch (Throwable t) { return false; }
        }

        @JavascriptInterface
        public void setSecure(final boolean on) {
            runOnUiThread(new Runnable() {
                public void run() {
                    if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
                    else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
                }
            });
        }

        @JavascriptInterface
        public void scheduleDueItems(boolean enabled, int hour, int min, String itemsJson) {
            ReminderReceiver.scheduleDueItems(MainActivity.this, enabled, hour, min, itemsJson);
        }

        @JavascriptInterface
        public void scheduleDueAlerts(boolean enabled, int hour, int min, String title, String body) {
            ReminderReceiver.scheduleDueAlerts(MainActivity.this, enabled, hour, min, title, body);
        }

        @JavascriptInterface
        public void schedulePlannedList(boolean enabled, String shiftsJson) {
            ReminderReceiver.schedulePlannedList(MainActivity.this, enabled, shiftsJson);
        }

        @JavascriptInterface
        public void schedulePlannedShift(long triggerAtMs, String title, String body) {
            ReminderReceiver.schedulePlannedShift(MainActivity.this, triggerAtMs, title, body);
        }

        @JavascriptInterface
        public void sendTestNotification() {
            ReminderReceiver.sendTest(MainActivity.this);
        }

        @JavascriptInterface
        public void scheduleReminder(final boolean enabled, final int hour, final int min) {
            ReminderReceiver.schedule(MainActivity.this, enabled, hour, min);
        }

        @JavascriptInterface
        public boolean printPage(final String jobName) {
            runOnUiThread(new Runnable() {
                public void run() {
                    try {
                        if (web == null) return;
                        PrintManager pm = (PrintManager) getSystemService(Context.PRINT_SERVICE);
                        if (pm == null) return;
                        String name = (jobName != null && jobName.length() > 0) ? jobName : "SweldoPulse Statement";
                        PrintDocumentAdapter adapter = web.createPrintDocumentAdapter(name);
                        pm.print(name, adapter, new PrintAttributes.Builder().build());
                    } catch (Throwable ignored) { }
                }
            });
            return true;
        }

        @JavascriptInterface
        public boolean saveImage(String dataUrl, String name) {
            try {
                byte[] raw = Base64.decode(dataUrl.substring(dataUrl.indexOf(',') + 1), Base64.DEFAULT);
                String safeName = (name != null && name.length() > 0) ? name : "SweldoPulse-payslip.png";
                if (!safeName.toLowerCase().endsWith(".png")) safeName += ".png";
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentResolver cr = getContentResolver();
                    ContentValues cv = new ContentValues();
                    cv.put(MediaStore.MediaColumns.DISPLAY_NAME, safeName);
                    cv.put(MediaStore.MediaColumns.MIME_TYPE, "image/png");
                    cv.put("relative_path", "Pictures/SweldoPulse");
                    cv.put("is_pending", 1);
                    Uri uri = cr.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, cv);
                    if (uri == null) return false;
                    OutputStream os = null;
                    try {
                        os = cr.openOutputStream(uri);
                        if (os == null) return false;
                        os.write(raw);
                        os.flush();
                    } finally {
                        if (os != null) try { os.close(); } catch (Throwable ignored) {}
                    }
                    ContentValues done = new ContentValues();
                    done.put("is_pending", 0);
                    cr.update(uri, done, null, null);
                    return true;
                }
                if (checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED) {
                    requestPermissions(new String[]{Manifest.permission.WRITE_EXTERNAL_STORAGE}, REQ_STORAGE);
                    return false;
                }
                Bitmap bmp = BitmapFactory.decodeByteArray(raw, 0, raw.length);
                String url = MediaStore.Images.Media.insertImage(getContentResolver(), bmp, safeName, "SweldoPulse payslip");
                return url != null;
            } catch (Throwable t) { return false; }
        }

        @JavascriptInterface
        public void notify(String title, String body) {
            try {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(POST_NOTIF_PERM) != PackageManager.PERMISSION_GRANTED) {
                    return;
                }
                NotificationManager nm = (NotificationManager) getSystemService(Context.NOTIFICATION_SERVICE);
                Notification.Builder nb = new Notification.Builder(MainActivity.this);
                if (Build.VERSION.SDK_INT >= 26) {
                    Class<?> cc = Class.forName("android.app.NotificationChannel");
                    Object ch = cc.getConstructor(String.class, CharSequence.class, int.class).newInstance("shifts", "Shift reminders", 3);
                    nm.getClass().getMethod("createNotificationChannel", cc).invoke(nm, ch);
                    nb.getClass().getMethod("setChannelId", String.class).invoke(nb, "shifts");
                }
                Intent launch = new Intent(MainActivity.this, MainActivity.class);
                launch.putExtra("open_log_shift", true);
                launch.addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
                int flags = PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;
                PendingIntent pi = PendingIntent.getActivity(MainActivity.this, 0, launch, flags);
                nb.setSmallIcon(R.drawable.ic_stat_pulse).setColor(0xFF4F46E5).setContentTitle(title).setContentText(body).setContentIntent(pi).setAutoCancel(true);
                nm.notify(notifId++, nb.build());
            } catch (Throwable t) { }
        }
    }
}
