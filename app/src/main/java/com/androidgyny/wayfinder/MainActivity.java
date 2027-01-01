package com.androidgyny.wayfinder;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.database.Cursor;
import android.database.sqlite.*;
import android.graphics.*;
import android.hardware.input.InputManager;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.media.AudioAttributes;
import android.media.SoundPool;
import android.content.res.AssetFileDescriptor;
import android.os.*;
import android.util.Log;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import org.json.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.*;
import java.util.concurrent.*;
import java.util.zip.*;

public class MainActivity extends Activity {
    private static final String COVER_NAME="[a-zA-Z0-9-]+\\.(?i:jpg|png)";
    private static final String USER_ART="user/"+COVER_NAME;
    static boolean pngCover(String name){return name.toLowerCase(java.util.Locale.ROOT).endsWith(".png");}
    private static final String ORIGIN="https://appassets.androidplatform.net";
    private static final int COVER=10, EXPORT=11, IMPORT=12, SHORTCUT=13, UNINSTALL=19, FONT=20;
    private volatile LauncherApps.PinItemRequest pendingPin;
    private volatile JSONObject pendingShortcut;
    private boolean startupTouch; private StartupVideo startup; private int startupSkipKey=-1; private WebView web; private Library db; private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private volatile boolean keyboardVisible;
    private ArtworkBrowser artworkBrowser; private final ExecutorService artworkWorker=Executors.newFixedThreadPool(2);
    private final ExecutorService artworkLookupWorker=Executors.newSingleThreadExecutor(); private Future<?> artworkLookupTask;
    private CustomFont customFont; private BackdropImage background; private AmbientAudio ambient; private Artwork artwork; private File covers; private String pickingId=""; private boolean ready=false;
    private final Handler directionHandler=new Handler(Looper.getMainLooper()); private String heldDirection; private int heldKey=-1,heldDevice=-1; private long directionStarted;
    private final Runnable repeatDirection=new Runnable(){public void run(){if(heldDirection==null)return;if(!ready||!hasWindowFocus()||startup.active()){stopDirection();return;}key(heldDirection,true);directionHandler.postDelayed(this,SystemClock.uptimeMillis()-directionStarted>900?65:110);}};
    private void startDirection(String direction,int keyCode,int deviceId){
        // Axis noise and duplicate key/hat reports must not restart the hold delay.
        if(direction.equals(heldDirection)&&heldDevice==deviceId){
            // A duplicate hat event must not erase the key that owns the release.
            if(keyCode!=-1)heldKey=keyCode;
            return;
        }
        stopDirection();heldKey=keyCode;heldDevice=deviceId;heldDirection=direction;directionStarted=SystemClock.uptimeMillis();
        key(direction);directionHandler.postDelayed(repeatDirection,280);
    }
    private void stopDirection(){
        directionHandler.removeCallbacks(repeatDirection);
        if(heldDirection!=null&&ready&&web!=null)web.evaluateJavascript("window.tcReleaseDirection?.();window.ulmReleaseDirection?.();window.viennaReleaseDirection?.()",null);
        heldDirection=null;heldKey=-1;heldDevice=-1;
    }
    private boolean leftTriggerKey,rightTriggerKey,leftTriggerAxis,rightTriggerAxis;
    private InputManager inputManager;
    private final StickNavigation stickNavigation=new StickNavigation();
    private void cancelControllerInput(){if(ready&&web!=null)web.evaluateJavascript("window.cancelSendaiBumper?.();window.cancelSendaiEdit?.();window.cancelPageTrigger?.();window.releaseInteractionPress?.()",null);for(int id:InputDevice.getDeviceIds())stickNavigation.suppress(id);stopDirection();leftTriggerKey=rightTriggerKey=leftTriggerAxis=rightTriggerAxis=false;startupSkipKey=-1;}
    private final InputManager.InputDeviceListener inputDevices=new InputManager.InputDeviceListener(){
        public void onInputDeviceAdded(int id){}
        public void onInputDeviceChanged(int id){}
        public void onInputDeviceRemoved(int id){cancelControllerInput();}
    };
    private volatile float effectsGain=1f;
    private SoundPool sounds; private final Map<String,Integer> soundIds=new ConcurrentHashMap<>(); private final Set<Integer> loadedSounds=ConcurrentHashMap.newKeySet();
    private volatile boolean restoreBusy; private JSONArray pendingCategoryArtwork; private JSONArray pendingCategoryOrder; private JSONArray pendingAppPreferences; private JSONArray pendingAppSections; private JSONArray pendingImport; private File pendingDir;
    private final AppIconPacks appIconPacks=new AppIconPacks(this);
    private final Map<String,byte[]> iconCache=new ConcurrentHashMap<>();
    private static JSONObject obj(String raw) throws JSONException { return new JSONObject(raw); }
    private String read(InputStream in,int max) throws IOException { return new String(bytes(in,max),StandardCharsets.UTF_8); }
    private byte[] bytes(InputStream in,int max) throws IOException { try(InputStream input=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[32768];int n,total=0;while((n=input.read(b))!=-1){total+=n;if(total>max)throw new IOException("File is too large");out.write(b,0,n);}return out.toByteArray();} }
    private void emit(String event,JSONObject payload){runOnUiThread(()->{if(web!=null)web.evaluateJavascript("window.nativeEvent&&window.nativeEvent("+JSONObject.quote(event)+","+payload.toString()+")",null);});}
    private JSONObject data(String key,Object value){JSONObject o=new JSONObject();try{o.put(key,value);}catch(Exception ignored){}return o;}
    private void notice(String message){emit("notice",data("message",message));}
    private String result(boolean ok,String message){JSONObject o=data("ok",ok);try{o.put("message",message);}catch(Exception ignored){}return o.toString();}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);gemini.removeRetiredCredentials();inputManager=getSystemService(InputManager.class);if(inputManager!=null)inputManager.registerInputDeviceListener(inputDevices,directionHandler);getWindow().setStatusBarColor(Color.rgb(17,22,21));getWindow().setNavigationBarColor(Color.rgb(17,22,21));
        covers=new File(getFilesDir(),"covers");covers.mkdirs();customFont=new CustomFont(this);artwork=new Artwork(this);background=new BackdropImage(this);db=new Library();db.getWritableDatabase();
        sounds=new SoundPool.Builder().setMaxStreams(3).setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()).build();
        sounds.setOnLoadCompleteListener((pool,id,status)->{if(status==0)loadedSounds.add(id);else Log.w("WayfinderSound","Could not load sound "+id);});
        for(String name:new String[]{"move","select","back","page","launch"})try(AssetFileDescriptor fd=getAssets().openFd("sounds/"+name+(name.equals("launch")?".wav":".ogg"))){soundIds.put(name,sounds.load(fd,1));}catch(IOException e){Log.w("WayfinderSound","Could not load "+name,e);}
        for(String scheme:new String[]{"durango-","checkout-","aperture-","detent-","harbor-","signal-","press-","glide-","pebble-","prism-","felt-","dial-","pop-","carbon-","pointer-","ripple-","vellum-","chime-","sonar-"})for(String cue:new String[]{"move","select","back","page","launch","category"}){
            if("category".equals(cue)&&!"press-".equals(scheme)&&!"glide-".equals(scheme))continue;
            String name=scheme+cue;
            try(AssetFileDescriptor fd=getAssets().openFd("sounds/"+name+".wav")){
                soundIds.put(name,sounds.load(fd,1));
            }catch(IOException e){Log.w("WayfinderSound","Could not load "+name,e);}
        }
        web=new WebView(this);web.setSoundEffectsEnabled(false);web.setHapticFeedbackEnabled(false);web.setBackgroundColor(Color.rgb(17,22,21));android.widget.FrameLayout root=new android.widget.FrameLayout(this);root.addView(web,new android.widget.FrameLayout.LayoutParams(-1,-1));if(Build.VERSION.SDK_INT>=35){
            // Android 15 lays the window out behind system bars. Inset only the
            // library so the startup overlay can still cover the whole window.
            root.setBackgroundColor(Color.rgb(17,22,21));
            WebView libraryView=web;
            root.setOnApplyWindowInsetsListener((view,insets)->{
                int types=WindowInsets.Type.displayCutout()|WindowInsets.Type.ime();
                if(!sendaiFullscreen)types|=WindowInsets.Type.systemBars();
                android.graphics.Insets safe=insets.getInsets(types);
                android.widget.FrameLayout.LayoutParams lp=(android.widget.FrameLayout.LayoutParams)libraryView.getLayoutParams();
                if(lp.leftMargin!=safe.left||lp.topMargin!=safe.top||lp.rightMargin!=safe.right||lp.bottomMargin!=safe.bottom){
                    lp.setMargins(safe.left,safe.top,safe.right,safe.bottom);
                    libraryView.setLayoutParams(lp);
                }
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);startup=new StartupVideo(this,root);ambient=new AmbientAudio(this,()->startup.active(),this::notice);
        WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setSupportMultipleWindows(false);s.setMediaPlaybackRequiresUserGesture(true);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);web.addJavascriptInterface(new Bridge(),"Portal");
        root.getViewTreeObserver().addOnGlobalLayoutListener(()->{
            boolean visible;
            WindowInsets insets=root.getRootWindowInsets();
            if(Build.VERSION.SDK_INT>=30&&insets!=null)visible=insets.isVisible(WindowInsets.Type.ime());
            else{
                Rect frame=new Rect();root.getWindowVisibleDisplayFrame(frame);
                int fullHeight=root.getRootView().getHeight();
                visible=fullHeight-frame.bottom>Math.max(100*getResources().getDisplayMetrics().density,fullHeight*.15f);
            }
            if(visible!=keyboardVisible){keyboardVisible=visible;if(web!=null)web.evaluateJavascript("window.wayfinderKeyboardChanged&&window.wayfinderKeyboardChanged("+visible+")",null);}
        });
        web.setWebChromeClient(new WebChromeClient(){@Override public boolean onConsoleMessage(ConsoleMessage m){Log.d("WayfinderWeb",m.message()+" @"+m.lineNumber());return true;}});
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return !local(r.getUrl());}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                Uri u=r.getUrl();if(!local(u))return response("text/plain",new byte[0],403);
                String path=u.getPath();try{
                    if(path==null||path.contains("..")||path.contains("\\"))return response("text/plain",new byte[0],403);
                    if(path.startsWith("/font/"))return customFont.response(path.substring(6));
                    if(path.startsWith("/background/"))return background.response(path.substring(12));
                    if(path.startsWith("/art-preview/"))return response("image/jpeg",artwork.preview(path.substring(13)),200);
                    if(path.equals("/art-remote/"))return response("image/jpeg",artwork.remote(u.getQueryParameter("url")),200);
                    if(path.startsWith("/user/")){
                        String n=path.substring(6);
                        if(!n.matches(COVER_NAME))throw new IOException();
                        File cover=new File(covers,n);
                        String coverType=pngCover(n)?"image/png":"image/jpeg";
                        if("list".equals(u.getQueryParameter("size"))){
                            byte[] small=listCovers.get(cover);
                            if(small!=null)return response(coverType,small,200);
                        }
                        return new WebResourceResponse(coverType,null,new FileInputStream(cover));
                    }
                    if(path.startsWith("/art-icon/")){String pkg=path.substring(10);if(!pkg.matches("[a-zA-Z0-9_.]+"))throw new IOException();return response("image/png",icon(pkg,512),200);}
                    if(path.startsWith("/app-icon/")){String pkg=path.substring(10);if(!pkg.matches("[a-zA-Z0-9_.]+"))throw new IOException();byte[] packed=null;try{String name=r.getUrl().getQueryParameter("drawable");packed=name==null?appIconPacks.icon(r.getUrl().getQueryParameter("pack"),pkg):appIconPacks.named(r.getUrl().getQueryParameter("pack"),name);}catch(Exception ignored){}if(packed==null&&"1".equals(r.getUrl().getQueryParameter("preview")))return response("text/plain",new byte[0],404);return response("image/png",packed==null?icon(pkg):packed,200);}
                    if(path.startsWith("/icon/")){String pkg=path.substring(6);if(!pkg.matches("[a-zA-Z0-9_.]+"))throw new IOException();return response("image/png",icon(pkg),200);}
                    String file=path.equals("/")?"www/index.html":"www"+path;
                    String mime=path.endsWith(".ttf")?"font/ttf":path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":path.endsWith(".jpg")?"image/jpeg":path.endsWith(".webp")?"image/webp":path.endsWith(".svg")?"image/svg+xml":"text/html";
                    WebResourceResponse out=new WebResourceResponse(mime,mime.startsWith("image/")?null:"UTF-8",getAssets().open(file));
                    Map<String,String> headers=new HashMap<>();headers.put("Content-Security-Policy","default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'");out.setResponseHeaders(headers);return out;
                }catch(Exception e){return response("text/plain",new byte[0],404);}
            }
            @Override public void onPageFinished(WebView v,String url){if(!ready){ready=true;finishUninstall(false);focusStartupGame();deliverPendingShortcut();}}
        });web.loadUrl(ORIGIN+"/index.html");startup.initial();receivePinnedShortcut(state!=null&&state.containsKey("pinIntent")?(Intent)state.getParcelable("pinIntent"):getIntent());
    }
    @Override protected void onNewIntent(Intent intent){super.onNewIntent(intent);setIntent(intent);receivePinnedShortcut(intent);}
    void focusStartupGame(){if(web!=null)web.post(()->{if(web!=null){web.requestFocus();web.evaluateJavascript("window.focusStartupGame&&window.focusStartupGame(true)",null);}});}
    private final ListCovers listCovers=new ListCovers();
    private boolean local(Uri u){return "https".equals(u.getScheme())&&"appassets.androidplatform.net".equals(u.getHost())&&(u.getPort()==-1||u.getPort()==443);}
    private WebResourceResponse response(String mime,byte[] b,int status){return new WebResourceResponse(mime,null,status,status==200?"OK":status==404?"Not Found":"Forbidden",Collections.emptyMap(),new ByteArrayInputStream(b));}
    private byte[] icon(String pkg) throws Exception {return icon(pkg,192);}
    private byte[] icon(String pkg,int size) throws Exception {String cacheKey=pkg+"/"+size;byte[] found=iconCache.get(cacheKey);if(found!=null)return found;Drawable d=getPackageManager().getApplicationIcon(pkg);Bitmap b=Bitmap.createBitmap(size,size,Bitmap.Config.ARGB_8888);Canvas c=new Canvas(b);d.setBounds(0,0,size,size);d.draw(c);ByteArrayOutputStream out=new ByteArrayOutputStream();b.compress(Bitmap.CompressFormat.PNG,100,out);b.recycle();byte[] a=out.toByteArray();if(iconCache.size()<300)iconCache.put(cacheKey,a);return a;}
    @Override protected void onResume(){super.onResume();if(ambient!=null)ambient.resume();if(web!=null)web.onResume();if(ready){web.evaluateJavascript("window.onNativeResume&&window.onNativeResume()",null);emit("homeStatus",new JSONObject());}}
    @Override protected void onPause(){if(ambient!=null)ambient.leave();cancelControllerInput();if(startup!=null)startup.dismiss();if(web!=null){web.evaluateJavascript("window.onNativePause&&window.onNativePause();window.persist&&window.persist()",null);web.onPause();}leftTriggerKey=rightTriggerKey=leftTriggerAxis=rightTriggerAxis=false;super.onPause();}
    @Override protected void onDestroy(){cancelControllerInput();if(inputManager!=null)inputManager.unregisterInputDeviceListener(inputDevices);if(ambient!=null)ambient.destroy();if(startup!=null)startup.dismiss();if(web!=null){web.removeJavascriptInterface("Portal");web.destroy();web=null;}if(sounds!=null){sounds.release();sounds=null;}if(artworkBrowser!=null)artworkBrowser.dismiss();artworkWorker.shutdownNow();artworkLookupWorker.shutdownNow();worker.shutdown();aiWorker.shutdownNow();gemini.cancelAll();aiSnapshots.clear();db.close();super.onDestroy();}
    private volatile int batteryStatus=BatteryManager.BATTERY_STATUS_UNKNOWN;
    private final BroadcastReceiver batteryUpdates=new BroadcastReceiver(){
        @Override public void onReceive(Context context,Intent intent){
            batteryStatus=intent.getIntExtra(BatteryManager.EXTRA_STATUS,BatteryManager.BATTERY_STATUS_UNKNOWN);
            if(ready && web!=null)
                web.evaluateJavascript("window.refreshImmersiveBattery?.()",null);
        }
    };
    @Override protected void onStart(){
        super.onStart();
        registerReceiver(batteryUpdates,new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
    }
    @Override protected void onStop(){
        unregisterReceiver(batteryUpdates);
        super.onStop();
    }
    private boolean isHomeLauncher(){
        Intent home=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        ResolveInfo match=getPackageManager().resolveActivity(home,PackageManager.MATCH_DEFAULT_ONLY);
        return match!=null&&match.activityInfo!=null&&getPackageName().equals(match.activityInfo.packageName);
    }
    @Override public void onBackPressed(){if(startup.active()){startup.finishPlayback();return;}web.evaluateJavascript("window.nativeBack&&window.nativeBack()",value->{if(!"true".equals(value)&&!isHomeLauncher())moveTaskToBack(true);});}
    private boolean sendaiFullscreen;
    private Integer previousBarsBehavior;
    private void applySendaiFullscreen(boolean enabled){
        sendaiFullscreen=enabled;
        if(Build.VERSION.SDK_INT>=35&&web!=null)web.requestApplyInsets();
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController bars=getWindow().getInsetsController();
            if(bars==null)return;
            if(enabled){
                // Preserve the window's own behavior across repeated focus changes.
                if(previousBarsBehavior==null)previousBarsBehavior=bars.getSystemBarsBehavior();
                bars.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                bars.hide(WindowInsets.Type.systemBars());
            }else{
                if(previousBarsBehavior!=null){
                    bars.setSystemBarsBehavior(previousBarsBehavior);
                    previousBarsBehavior=null;
                }
                bars.show(WindowInsets.Type.systemBars());
            }
        }else{
            View decor=getWindow().getDecorView();
            int mask=View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY;
            int flags=decor.getSystemUiVisibility();
            decor.setSystemUiVisibility(enabled?flags|mask:flags&~mask);
        }
    }
    private void key(String key){key(key,false);}
    private void key(String key,boolean repeat){web.evaluateJavascript("window.controller&&window.controller("+JSONObject.quote(key)+","+repeat+")",null);}
    @Override public boolean dispatchTouchEvent(MotionEvent e){
        if(startup==null||(!startup.active()&&!startupTouch))return super.dispatchTouchEvent(e);
        // Consume the entire gesture so releasing over the library cannot launch a game.
        int action=e.getActionMasked();
        startupTouch=action!=MotionEvent.ACTION_UP&&action!=MotionEvent.ACTION_CANCEL;
        if(action==MotionEvent.ACTION_UP)startup.finishPlayback();
        return true;
    }
    @Override public boolean dispatchKeyEvent(KeyEvent e){int k=e.getKeyCode();String action=null;
        if(k==startupSkipKey){if(e.getAction()==KeyEvent.ACTION_UP)startupSkipKey=-1;return true;}
        if(startup.active()&&k!=KeyEvent.KEYCODE_VOLUME_UP&&k!=KeyEvent.KEYCODE_VOLUME_DOWN&&k!=KeyEvent.KEYCODE_POWER){if(e.getAction()==KeyEvent.ACTION_DOWN){startupSkipKey=k;startup.finishPlayback();}return true;}
        if(ready&&(k==KeyEvent.KEYCODE_BUTTON_L2||k==KeyEvent.KEYCODE_BUTTON_R2)){trigger(k==KeyEvent.KEYCODE_BUTTON_L2,e.getAction()==KeyEvent.ACTION_DOWN,false);return true;}
        if(k==KeyEvent.KEYCODE_BUTTON_THUMBR){if(ready&&e.getAction()==KeyEvent.ACTION_DOWN&&e.getRepeatCount()==0)key("controls");return true;}
        if(k==KeyEvent.KEYCODE_BUTTON_THUMBL)action="apps";else if(k==KeyEvent.KEYCODE_BUTTON_SELECT)action="favorite";else if(k==KeyEvent.KEYCODE_BUTTON_A||k==KeyEvent.KEYCODE_DPAD_CENTER)action="activate";else if(k==KeyEvent.KEYCODE_BUTTON_B)action="back";else if(k==KeyEvent.KEYCODE_BUTTON_X)action="edit";else if(k==KeyEvent.KEYCODE_BUTTON_Y)action="search";else if(k==KeyEvent.KEYCODE_BUTTON_L1)action="genrePrev";else if(k==KeyEvent.KEYCODE_BUTTON_R1)action="genreNext";else if(k==KeyEvent.KEYCODE_BUTTON_START)action="menu";
        else if(k==KeyEvent.KEYCODE_DPAD_UP)action="up";else if(k==KeyEvent.KEYCODE_DPAD_DOWN)action="down";else if(k==KeyEvent.KEYCODE_DPAD_LEFT)action="left";else if(k==KeyEvent.KEYCODE_DPAD_RIGHT)action="right";
        if(action!=null&&ready&&(k==KeyEvent.KEYCODE_DPAD_UP||k==KeyEvent.KEYCODE_DPAD_DOWN||k==KeyEvent.KEYCODE_DPAD_LEFT||k==KeyEvent.KEYCODE_DPAD_RIGHT)){if(e.getAction()==KeyEvent.ACTION_UP){if(k==heldKey&&e.getDeviceId()==heldDevice)stopDirection();}else if(e.getAction()==KeyEvent.ACTION_DOWN&&e.getRepeatCount()==0){stickNavigation.suppress(e.getDeviceId());startDirection(action,k,e.getDeviceId());}return true;}
        if(ready && ("genreNext".equals(action)||"genrePrev".equals(action))){
            web.evaluateJavascript("window.sendaiBumper?.("+JSONObject.quote(action)+","+(e.getAction()==KeyEvent.ACTION_DOWN)+","+e.getRepeatCount()+","+e.isCanceled()+","+e.isLongPress()+")",null);
            return true;
        }
        if(ready && "edit".equals(action)){
            if(e.isLongPress() && e.getAction()==KeyEvent.ACTION_DOWN)web.evaluateJavascript("window.sendaiHoldEdit?.()",null);
            else if(e.getRepeatCount()==0)web.evaluateJavascript("window.sendaiEditKey?.("+(e.getAction()==KeyEvent.ACTION_DOWN)+","+e.isCanceled()+")",null);
            return true;
        }
        if(ready&&("activate".equals(action)||"favorite".equals(action))&&e.getRepeatCount()==0){
            String token=e.getDeviceId()+"/"+k;
            web.evaluateJavascript("window.interactionKey?.("+JSONObject.quote(action)+","+JSONObject.quote(token)+","+(e.getAction()==KeyEvent.ACTION_DOWN)+")",null);
        }
        if(action!=null&&ready){if(e.getAction()==KeyEvent.ACTION_DOWN&&(action.equals("genrePrev")||action.equals("genreNext")||e.getRepeatCount()==0))key(action);return true;}return super.dispatchKeyEvent(e);
    }
    @Override public void onWindowFocusChanged(boolean focused){super.onWindowFocusChanged(focused);if(!focused)cancelControllerInput();else if(sendaiFullscreen)applySendaiFullscreen(true);}
    private void trigger(boolean left,boolean down,boolean analog){
        boolean was=left?(leftTriggerKey||leftTriggerAxis):(rightTriggerKey||rightTriggerAxis);
        if(left){if(analog)leftTriggerAxis=down;else leftTriggerKey=down;}
        else{if(analog)rightTriggerAxis=down;else rightTriggerKey=down;}
        boolean pressed=left?(leftTriggerKey||leftTriggerAxis):(rightTriggerKey||rightTriggerAxis);
        if(ready && pressed!=was)web.evaluateJavascript("window.pageTrigger?.("+(left?-1:1)+","+pressed+")",null);
    }
    @Override public boolean dispatchGenericMotionEvent(MotionEvent e){
        // Handle controller axes before WebView can consume them as browser navigation.
        if((e.getSource()&InputDevice.SOURCE_JOYSTICK)==InputDevice.SOURCE_JOYSTICK&&e.getAction()==MotionEvent.ACTION_MOVE)return onGenericMotionEvent(e);
        return super.dispatchGenericMotionEvent(e);
    }
    @Override public boolean onGenericMotionEvent(MotionEvent e){
        if(startup.active())return true;
        if((e.getSource()&InputDevice.SOURCE_JOYSTICK)!=InputDevice.SOURCE_JOYSTICK||e.getAction()!=MotionEvent.ACTION_MOVE)return super.onGenericMotionEvent(e);
        if(!ready||!hasWindowFocus())return true;
        float lt=Math.max(e.getAxisValue(MotionEvent.AXIS_LTRIGGER),e.getAxisValue(MotionEvent.AXIS_BRAKE)),rt=Math.max(e.getAxisValue(MotionEvent.AXIS_RTRIGGER),e.getAxisValue(MotionEvent.AXIS_GAS));
        trigger(true,lt>(leftTriggerAxis?.25f:.55f),true);trigger(false,rt>(rightTriggerAxis?.25f:.55f),true);
        if(heldKey!=-1){stickNavigation.observeNeutral(e.getDeviceId(),e.getAxisValue(MotionEvent.AXIS_X),e.getAxisValue(MotionEvent.AXIS_Y));return true;}
        float x=e.getAxisValue(MotionEvent.AXIS_HAT_X),y=e.getAxisValue(MotionEvent.AXIS_HAT_Y);
        // Hats and digital D-pad keys must not hand control to an already displaced stick.
        String direction;
        if(Math.max(Math.abs(x),Math.abs(y))>=.4f){
            stickNavigation.suppress(e.getDeviceId());
            stickNavigation.observeNeutral(e.getDeviceId(),e.getAxisValue(MotionEvent.AXIS_X),e.getAxisValue(MotionEvent.AXIS_Y));
            direction=Math.abs(x)>Math.abs(y)?(x>0?"right":"left"):(y>0?"down":"up");
        }else direction=stickNavigation.direction(e.getDeviceId(),e.getAxisValue(MotionEvent.AXIS_X),e.getAxisValue(MotionEvent.AXIS_Y));
        if(direction==null){if(heldKey==-1&&e.getDeviceId()==heldDevice)stopDirection();}
        else startDirection(direction,-1,e.getDeviceId());
        return true;
    }

    private final GeminiCategories gemini=new GeminiCategories(this);
    private final ExecutorService aiWorker=Executors.newSingleThreadExecutor();
    private final Map<String,JSONObject> aiSnapshots=new ConcurrentHashMap<>();
    private final Map<String,Future<?>> aiTasks=new ConcurrentHashMap<>();
    private final Map<String,Thread> aiThreads=new ConcurrentHashMap<>();
    private String aiFingerprint(JSONArray records,String order) throws Exception {
        JSONArray snapshot=new JSONArray();for(int i=0;i<records.length();i++){JSONObject g=records.getJSONObject(i);snapshot.put(new JSONArray().put(g.getString("id")).put(g.getString("title")).put(g.getString("package")).put(g.getString("genre")));}
        return snapshot.toString()+order;
    }
    private class Library extends SQLiteOpenHelper {
        Library(){super(MainActivity.this,"library.db",null,3);}
        @Override public void onCreate(SQLiteDatabase d){d.execSQL("CREATE TABLE games (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)");d.execSQL("CREATE TABLE library_meta (name TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)");try{JSONArray a=new JSONArray(read(getAssets().open("library.json"),12000000));for(int i=0;i<a.length();i++){JSONObject g=a.getJSONObject(i);ContentValues v=new ContentValues();v.put("id",g.getString("id"));v.put("record",g.toString());d.insertOrThrow("games",null,v);}}catch(Exception e){throw new RuntimeException(e);}}
        @Override public void onUpgrade(SQLiteDatabase d,int a,int b){
            if(a<3){d.execSQL("CREATE TABLE library_meta (name TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL)");ContentValues v=new ContentValues();v.put("name","categoryOrder");v.put("value",getPreferences(0).getString("categoryOrder","[]"));d.insertOrThrow("library_meta",null,v);}
            if(a<2){try{JSONArray records=new JSONArray();try(Cursor c=d.rawQuery("SELECT record FROM games",null)){while(c.moveToNext())records.put(new JSONObject(c.getString(0)));}for(int i=0;i<records.length();i++){JSONObject g=records.getJSONObject(i);normalizeRecord(g);ContentValues v=new ContentValues();v.put("record",g.toString());d.update("games",v,"id=?",new String[]{g.getString("id")});}}catch(Exception e){throw new RuntimeException("Could not upgrade library",e);}}
        }
        synchronized JSONArray all(){JSONArray a=new JSONArray();try(Cursor c=getReadableDatabase().rawQuery("SELECT record FROM games ORDER BY id",null)){while(c.moveToNext())try{a.put(new JSONObject(c.getString(0)));}catch(Exception e){throw new RuntimeException(e);}}return a;}
        // Run on the JavaScript bridge thread, before returning the library. Original
        // personal builds kept covers in the APK; updates must not own user artwork.
        synchronized void migrateBundledCovers(){
            JSONArray records=all();Map<String,String> migrated=new HashMap<>();List<JSONObject> updates=new ArrayList<>();
            for(int i=0;i<records.length();i++){
                JSONObject game=records.optJSONObject(i);String image=game.optString("image");
                if(!image.matches("art/[0-9]+\\.jpg"))continue;
                File temporary=null;
                try{
                    String stored=migrated.get(image);
                    if(stored==null){
                        String name=UUID.randomUUID()+".jpg";File target=new File(covers,name);
                        InputStream bundled;
                        try{bundled=getAssets().open("www/"+image);}
                        catch(java.io.FileNotFoundException missing){
                            // Only a missing bundled source warrants replacing the cover reference.
                            getPackageManager().getApplicationIcon(game.getString("package"));
                            game.put("image","icon/"+game.getString("package"));game.put("fallback",true);updates.add(game);continue;
                        }
                        try(InputStream in=bundled){
                        temporary=File.createTempFile("cover-migration-",".tmp",covers);
                        try(FileOutputStream out=new FileOutputStream(temporary)){
                            byte[] buffer=new byte[32768];int n;while((n=in.read(buffer))!=-1)out.write(buffer,0,n);out.getFD().sync();
                        }}
                        BitmapFactory.Options options=new BitmapFactory.Options();options.inJustDecodeBounds=true;
                        BitmapFactory.decodeFile(temporary.getPath(),options);
                        if(options.outWidth<=0||options.outHeight<=0)throw new IOException("Invalid bundled cover");
                        if(!temporary.renameTo(target))throw new IOException("Could not store cover");
                        stored="user/"+name;migrated.put(image,stored);
                    }
                    game.put("image",stored);updates.add(game);
                }catch(Exception e){Log.w("WayfinderCovers","Keeping original cover reference: "+image,e);}
                finally{if(temporary!=null&&temporary.exists())temporary.delete();}
            }
            if(updates.isEmpty())return;
            SQLiteDatabase database=getWritableDatabase();database.beginTransaction();
            try{
                for(JSONObject game:updates){ContentValues values=new ContentValues();values.put("record",game.toString());database.update("games",values,"id=?",new String[]{game.optString("id")});}
                database.setTransactionSuccessful();
                Log.i("WayfinderCovers","Moved "+updates.size()+" cover references into permanent storage");
            }finally{database.endTransaction();}
        }
        synchronized JSONObject get(String id) throws Exception {try(Cursor c=getReadableDatabase().rawQuery("SELECT record FROM games WHERE id=?",new String[]{id})){if(c.moveToFirst())return new JSONObject(c.getString(0));}throw new IOException("This game is no longer in the library");}
        synchronized void put(JSONObject g) throws Exception {validate(g);ContentValues v=new ContentValues();v.put("id",g.getString("id"));v.put("record",g.toString());if(getWritableDatabase().insertWithOnConflict("games",null,v,SQLiteDatabase.CONFLICT_REPLACE)==-1)throw new IOException("Could not save game");}
        synchronized void remove(String id){getWritableDatabase().delete("games","id=?",new String[]{id});}
        synchronized String order(){try(Cursor c=getReadableDatabase().rawQuery("SELECT value FROM library_meta WHERE name='categoryOrder'",null)){return c.moveToFirst()?c.getString(0):"[]";}}
        private void order(JSONArray order) throws Exception {validateCategoryOrder(order);ContentValues v=new ContentValues();v.put("name","categoryOrder");v.put("value",order.toString());if(getWritableDatabase().insertWithOnConflict("library_meta",null,v,SQLiteDatabase.CONFLICT_REPLACE)==-1)throw new IOException("Could not save category order");}
        synchronized void categories(JSONObject change) throws Exception {
            JSONArray moves=change.getJSONArray("moves"),order=change.getJSONArray("order");validateCategoryOrder(order);
            if(moves.length()>20000)throw new IOException("Too many games");
            SQLiteDatabase d=getWritableDatabase();d.beginTransaction();try{
                Set<String> ids=new HashSet<>();
                for(int i=0;i<moves.length();i++){JSONObject move=moves.getJSONObject(i);String id=move.getString("id"),to=move.getString("to").trim();
                    if(!ids.add(id)||to.isEmpty()||to.length()>100)throw new IOException("Invalid category change");
                    JSONObject game=get(id);if(!game.getString("genre").equals(move.getString("from")))throw new IOException("A game's category changed. Reopen Manage categories and try again.");
                    game.put("genre",to);put(game);
                }
                order(order);d.setTransactionSuccessful();
            }finally{d.endTransaction();}
        }
        synchronized void applyAi(JSONObject proposal) throws Exception {
            String request=proposal.getString("request");JSONObject snapshot=aiSnapshots.get(request);
            if(snapshot==null||!snapshot.getString("fingerprint").equals(aiFingerprint(all(),order())))throw new IOException("Your library or categories changed. Generate a fresh proposal.");
            JSONArray records=all(),categories=proposal.getJSONArray("categories"),assignments=proposal.getJSONArray("assignments");
            JSONArray proposedOrder=proposal.getJSONArray("order");
            if(snapshot.getBoolean("reorganize")){
                GeminiCategories.validateNames(categories,snapshot.getInt("maximum"));
                Set<String> used=new HashSet<>();for(int i=0;i<assignments.length();i++)used.add(assignments.getJSONObject(i).getString("category"));
                validateCategoryOrder(proposedOrder);if(proposedOrder.length()!=used.size())throw new IOException("Invalid proposed category order.");
                for(int i=0;i<proposedOrder.length();i++)if(!used.remove(proposedOrder.getString(i)))throw new IOException("Invalid proposed category order.");
            }else{
                Set<String> existing=new HashSet<>();JSONArray names=GeminiCategories.names(records);for(int i=0;i<names.length();i++)existing.add(names.getString(i));
                if(categories.length()!=existing.size())throw new IOException("Existing categories changed.");
                for(int i=0;i<categories.length();i++)if(!existing.remove(categories.getString(i)))throw new IOException("AI Sort must use existing categories.");
                if(!proposedOrder.toString().equals(order()))throw new IOException("AI Sort must preserve category order.");
            }
            GeminiCategories.validateAssignments(records,categories,assignments);
            JSONArray moves=new JSONArray();for(int i=0;i<assignments.length();i++){JSONObject a=assignments.getJSONObject(i),g=get(a.getString("id"));if(!g.getString("genre").equals(a.getString("category")))moves.put(new JSONObject().put("id",g.getString("id")).put("from",g.getString("genre")).put("to",a.getString("category")));}
            categories(new JSONObject().put("moves",moves).put("order",proposedOrder));aiSnapshots.remove(request);
        }
        synchronized void replace(JSONArray a) throws Exception {replace(a,null);}
        synchronized void replace(JSONArray a,JSONArray apps) throws Exception {replace(a,apps,null,null);}
        synchronized void replace(JSONArray a,JSONArray apps,JSONArray order) throws Exception {replace(a,apps,order,null);}
        synchronized void replace(JSONArray a,JSONArray apps,JSONArray order,JSONArray sections) throws Exception {replace(a,apps,order,sections,null);}
        synchronized void replace(JSONArray a,JSONArray apps,JSONArray order,JSONArray sections,JSONArray categoryArt) throws Exception {
            SQLiteDatabase d=getWritableDatabase();String previous=apps==null?null:getPreferences(0).getString("apps","[]"),previousSections=sections==null?null:getPreferences(0).getString("appSections","[]");String previousView=getPreferences(0).getString("view","{}");boolean preferencesTouched=false,complete=false;
            try{d.beginTransaction();try{
                d.delete("games",null,null);for(int i=0;i<a.length();i++)put(a.getJSONObject(i));
                if(apps!=null||sections!=null||categoryArt!=null){preferencesTouched=true;android.content.SharedPreferences.Editor editor=getPreferences(0).edit();if(apps!=null)editor.putString("apps",apps.toString());if(sections!=null)editor.putString("appSections",sections.toString());if(categoryArt!=null){JSONObject view=obj(previousView),portland=new JSONObject();JSONArray pairs=new JSONArray();for(int i=0;i<categoryArt.length();i++){JSONObject art=categoryArt.getJSONObject(i);pairs.put(new JSONArray().put(art.getString("name")).put(art.getString("image")));}portland.put("art",pairs);view.put("portland",portland);editor.putString("view",view.toString());}if(!editor.commit())throw new IOException("Could not save app organization");}
                if(order!=null)order(order);d.setTransactionSuccessful();
            }finally{d.endTransaction();}complete=true;
            }finally{if(!complete&&preferencesTouched){android.content.SharedPreferences.Editor rollback=getPreferences(0).edit();if(previous!=null)rollback.putString("apps",previous);if(previousSections!=null)rollback.putString("appSections",previousSections);if(categoryArt!=null)rollback.putString("view",previousView);rollback.commit();}}
        }
    }
    private boolean uninstallableRecord(JSONObject g){return "app".equals(g.optString("kind"))&&!g.has("intentUri")&&!getPackageName().equals(g.optString("package"));}
    private boolean packageInstalled(String pkg) throws Exception {
        try{return (getPackageManager().getApplicationInfo(pkg,0).flags&ApplicationInfo.FLAG_INSTALLED)!=0;}
        catch(PackageManager.NameNotFoundException e){return false;}
    }
    private void finishUninstall(boolean returned){
        String pkg=getPreferences(0).getString("pendingUninstall","");if(pkg.isEmpty())return;
        try{
            if(packageInstalled(pkg)){if(returned)getPreferences(0).edit().remove("pendingUninstall").commit();return;}
            JSONArray records=db.all();for(int i=0;i<records.length();i++){JSONObject g=records.getJSONObject(i);if(pkg.equals(g.optString("package"))&&uninstallableRecord(g))db.remove(g.getString("id"));}
            iconCache.keySet().removeIf(key->key.startsWith(pkg+"/"));
            getPreferences(0).edit().remove("pendingUninstall").commit();
            emit("appUninstalled",data("package",pkg));
        }catch(Exception e){notice("Could not refresh the library after uninstalling. Please reopen Wayfinder.");}
    }
    private void normalizeRecord(JSONObject g) throws JSONException {
        g.put("favorite",g.optBoolean("favorite",false));
        g.remove("original");g.remove("original_category");g.remove("classification");g.remove("entryId");
        g.put("kind",g.optString("kind").equals("shortcut")?"shortcut":"app");
    }
    private void validate(JSONObject g) throws Exception {
        normalizeRecord(g);
        String id=g.getString("id"),title=g.getString("title"),genre=g.getString("genre"),pkg=g.getString("package"),image=g.getString("image");
        if(!id.matches("[a-zA-Z0-9_-]{1,100}")||title.trim().isEmpty()||title.length()>250||genre.trim().isEmpty()||genre.length()>100||!pkg.matches("[a-zA-Z0-9_.]+"))throw new IOException("Invalid game details");
        if(!image.matches("art/[0-9]+\\.jpg|"+USER_ART+"|icon/[a-zA-Z0-9_.]+"))throw new IOException("Invalid cover image");
        if(g.has("component")){ComponentName component=ComponentName.unflattenFromString(g.getString("component"));if(component==null||!pkg.equals(component.getPackageName()))throw new IOException("Invalid game target");}
        if(g.has("shortcutId")&&(!g.optString("kind").equals("shortcut")||g.getString("shortcutId").isEmpty()||g.getString("shortcutId").length()>1000))throw new IOException("Invalid pinned shortcut");
        if(g.optString("intentUri").length()>16000)throw new IOException("Shortcut is too long");
    }
    private Intent target(JSONObject g) throws Exception {
        String pkg=g.getString("package");Intent intent;
        if(g.has("intentUri")){intent=Intent.parseUri(g.getString("intentUri"),0);if(intent.getComponent()==null||!pkg.equals(intent.getComponent().getPackageName()))throw new IOException("Invalid shortcut target");intent.setSelector(null);intent.setClipData(null);intent.setFlags(0);}
        else if(g.has("component")){intent=new Intent(g.optString("action",Intent.ACTION_MAIN));intent.setComponent(ComponentName.unflattenFromString(g.getString("component")));JSONObject extras=g.optJSONObject("extras");if(extras!=null){Iterator<String> it=extras.keys();while(it.hasNext()){String k=it.next();Object v=extras.get(k);if(v instanceof Integer)intent.putExtra(k,(int)v);else if(v instanceof Long)intent.putExtra(k,(long)v);else if(v instanceof Boolean)intent.putExtra(k,(boolean)v);else intent.putExtra(k,v.toString());}}}
        else{intent=getPackageManager().getLaunchIntentForPackage(pkg);if(intent==null)throw new ActivityNotFoundException("This app is not installed or has no launch screen");}
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);return intent;
    }
    private void validateCategoryOrder(JSONArray order) throws Exception {
        if(order.length()>20000)throw new IOException("Too many categories");Set<String> names=new HashSet<>();
        for(int i=0;i<order.length();i++){Object value=order.get(i);if(!(value instanceof String))throw new IOException("Invalid category order");String name=(String)value;if(name.trim().isEmpty()||name.length()>100||!names.add(name))throw new IOException("Invalid category order");}
    }
    public class Bridge {
        @JavascriptInterface public void cancelShortcut(String id){if(pendingShortcut!=null&&pendingShortcut.optString("id").equals(id)){pendingShortcut=null;pendingPin=null;}}
        @JavascriptInterface public void geminiCheckKey(){aiWorker.execute(()->{
            try{gemini.checkConnection(message->emit("aiKeyCheck",data("message",message)));emit("aiKeyCheckDone",data("message","Gemini connection and category requests work."));}
            catch(Exception e){emit("aiKeyCheckDone",data("message",e instanceof IOException?e.getMessage():"Could not check Gemini connection."));}
        });}
        @JavascriptInterface public boolean geminiHasKey(){return gemini.hasKey();}
        @JavascriptInterface public String geminiSaveKey(String key){try{gemini.saveKey(key);return result(true,key.trim().isEmpty()?"API key removed":"API key saved");}catch(Exception e){return result(false,e.getMessage());}}
        @JavascriptInterface public void geminiOpenKeys(){runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://aistudio.google.com/apikey")));}catch(Exception e){notice("Open aistudio.google.com/apikey in your browser.");}});}
        @JavascriptInterface public void aiCancel(String request){Future<?> task=aiTasks.remove(request);if(task!=null)task.cancel(true);gemini.cancel(aiThreads.get(request));aiSnapshots.remove(request);if(aiTasks.isEmpty())runOnUiThread(()->getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));}
        @JavascriptInterface public void aiOrganize(String request,boolean reorganize,int maximum){
            if(!request.matches("[a-zA-Z0-9_-]{1,100}"))return;
            runOnUiThread(()->getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
            FutureTask<Void> task=new FutureTask<>(()->{aiThreads.put(request,Thread.currentThread());try{
                JSONArray records;String fingerprint;synchronized(db){records=db.all();fingerprint=aiFingerprint(records,db.order());}
                JSONObject proposal=gemini.organize(records,reorganize,maximum,message->{Log.i("WayfinderAI",message);JSONObject event=data("request",request);try{event.put("message",message);}catch(Exception ignored){}emit("aiProgress",event);});
                if(Thread.currentThread().isInterrupted())return null;
                Log.i("WayfinderAI","Validated "+records.length()+" assignments; awaiting user review");aiSnapshots.put(request,new JSONObject().put("fingerprint",fingerprint).put("reorganize",reorganize).put("maximum",maximum));proposal.put("request",request);proposal.put("source",records);emit("aiProposal",proposal);
            }catch(Exception e){if(!Thread.currentThread().isInterrupted()){JSONObject event=data("request",request);try{event.put("message",e instanceof IOException?e.getMessage():"Could not prepare a valid proposal. Try again.");}catch(Exception ignored){}emit("aiError",event);}}
            finally{aiTasks.remove(request);aiThreads.remove(request);if(Thread.currentThread().isInterrupted())aiSnapshots.remove(request);if(aiTasks.isEmpty())runOnUiThread(()->getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));}return null;});aiTasks.put(request,task);aiWorker.execute(task);
        }
        @JavascriptInterface public String aiApply(String raw){try{db.applyAi(obj(raw));return result(true,"Organization saved");}catch(Exception e){return result(false,e.getMessage());}}
        @JavascriptInterface public void aiSuggest(String request,String raw){
            FutureTask<Void> task=new FutureTask<>(()->{aiThreads.put(request,Thread.currentThread());try{
                JSONObject item=obj(raw);boolean app=item.optBoolean("app");JSONArray categories=app?appSectionLabels():GeminiCategories.names(db.all());
                String category=gemini.suggest(item.getString("title"),item.getString("package"),categories);if(app)category=appSectionIdForLabel(category);
                if(!Thread.currentThread().isInterrupted()){JSONObject event=data("request",request);event.put("category",category);emit("aiSuggestion",event);}
            }catch(Exception e){if(!Thread.currentThread().isInterrupted()){JSONObject event=data("request",request);try{event.put("message",e instanceof IOException?e.getMessage():"Could not suggest a category. Try again.");}catch(Exception ignored){}emit("aiError",event);}}
            finally{aiTasks.remove(request);aiThreads.remove(request);}return null;});aiTasks.put(request,task);aiWorker.execute(task);
        }
        @JavascriptInterface public String categoryOrder(){return db.order();}
        @JavascriptInterface public String changeCategories(String raw){try{db.categories(obj(raw));return result(true,"Categories updated");}catch(Exception e){return result(false,e.getMessage());}}

        @JavascriptInterface public void libraryInfo(String request){worker.execute(()->{
            try{
                JSONObject info=data("request",request);JSONArray missing=new JSONArray(),icons=new JSONArray();
                JSONArray records=db.all();
                for(int i=0;i<records.length();i++){
                    JSONObject g=records.getJSONObject(i);String image=g.optString("image");boolean valid=false,isIcon=image.startsWith("icon/")||image.startsWith("art-icon/")||g.optBoolean("fallback");
                    try{
                        if(image.startsWith("icon/")||image.startsWith("art-icon/")){getPackageManager().getApplicationIcon(image.substring(image.indexOf('/')+1));valid=true;}
                        else if(image.matches(USER_ART)||image.startsWith("art/")){
                            try(InputStream in=image.startsWith("user/")?new FileInputStream(new File(covers,image.substring(5))):getAssets().open("www/"+image)){
                                BitmapFactory.Options o=new BitmapFactory.Options();o.inJustDecodeBounds=true;BitmapFactory.decodeStream(in,null,o);valid=o.outWidth>0&&o.outHeight>0;
                            }
                        }
                    }catch(Exception ignored){}
                    if(!valid)missing.put(g.getString("id"));else if(isIcon)icons.put(g.getString("id"));
                }
                info.put("missing",missing);info.put("icons",icons);info.put("coverBytes",directoryBytes(covers));
                File database=getDatabasePath("library.db");long databaseBytes=database.length()+new File(database.getPath()+"-wal").length()+new File(database.getPath()+"-shm").length();
                info.put("dataBytes",databaseBytes+directoryBytes(new File(getApplicationInfo().dataDir,"shared_prefs")));
                info.put("lastBackup",getPreferences(0).getLong("lastSuccessfulBackup",0));emit("libraryInfo",info);
            }catch(Exception e){emit("libraryInfo",data("request",request));}
        });}
        // Serve the fixed CP437 screen locally. WebView network connections stay disabled.
        @JavascriptInterface public String terminalBanner(){
            try {
                return android.util.Base64.encodeToString(bytes(getAssets().open("www/wayfinder.ans"),16384),android.util.Base64.NO_WRAP);
            } catch(IOException e){return "";}
        }
        @JavascriptInterface public String appVersion(){return BuildConfig.VERSION_NAME;}
        @JavascriptInterface public synchronized void artworkSearch(String session,String pkg){if(artworkLookupTask!=null)artworkLookupTask.cancel(true);artworkLookupTask=artworkLookupWorker.submit(()->{try{JSONObject event=data("session",session);event.put("items",artwork.playImages(pkg));emit("artworkResults",event);}catch(Exception e){JSONObject event=data("session",session);try{event.put("message","No artwork could be retrieved. Try opening the store page or another source.");}catch(Exception ignored){}emit("artworkSearchError",event);}});}
        @JavascriptInterface public void artworkDownload(String session,String url){worker.execute(()->{try{JSONObject event=data("session",session);event.put("image",artwork.importBytes(artwork.download(url,20000000)));emit("artworkImage",event);}catch(Exception e){JSONObject event=data("session",session);try{event.put("message","Could not load that image. Use a direct HTTPS image link, or download it and choose the file.");}catch(Exception ignored){}emit("artworkError",event);}});}
        @JavascriptInterface public void artworkSave(String session,String encoded){worker.execute(()->{try{if(encoded==null||encoded.length()>8000000||!encoded.startsWith("data:image/jpeg;base64,"))throw new IOException();byte[] raw=android.util.Base64.decode(encoded.substring(23),android.util.Base64.DEFAULT);String image=artwork.save(raw,covers);JSONObject event=data("session",session);event.put("image",image);emit("artworkSaved",event);}catch(Exception e){JSONObject event=data("session",session);try{event.put("message","Could not save artwork. Please try again.");}catch(Exception ignored){}emit("artworkError",event);}});}
        @JavascriptInterface public void openArtworkBrowser(String session,String url){runOnUiThread(()->{
            Uri u=Uri.parse(url);String h=u.getHost();if(!"https".equals(u.getScheme())||!("www.google.com".equals(h)||"play.google.com".equals(h)||"www.steamgriddb.com".equals(h)))return;
            if(artworkBrowser!=null)artworkBrowser.dismiss();
            final ArtworkBrowser[] current=new ArtworkBrowser[1];
            current[0]=new ArtworkBrowser(MainActivity.this,url,imageUrl->artworkWorker.execute(()->{
                try{String image=artwork.importBytes(artwork.download(imageUrl,20000000));runOnUiThread(()->{
                    if(!current[0].isShowing())return;current[0].dismiss();JSONObject event=data("session",session);try{event.put("image",image);}catch(Exception ignored){}emit("artworkImage",event);
                });}catch(Exception e){runOnUiThread(()->current[0].failed());}
            }));
            artworkBrowser=current[0];artworkBrowser.show();
        });}

        @JavascriptInterface public void sendaiFullscreen(boolean enabled){
            runOnUiThread(()->applySendaiFullscreen(enabled));
        }
        @JavascriptInterface public boolean batteryCharging(){
            // Use the same charging state as the system indicator. On some
            // handhelds isCharging() can disagree while the device is busy.
            int status=batteryStatus;
            if(status==BatteryManager.BATTERY_STATUS_CHARGING)return true;
            if(status==BatteryManager.BATTERY_STATUS_DISCHARGING || status==BatteryManager.BATTERY_STATUS_NOT_CHARGING)return false;
            BatteryManager battery=getSystemService(BatteryManager.class);
            return battery!=null && battery.isCharging();
        }
        @JavascriptInterface public int batteryPercent(){
            BatteryManager battery=getSystemService(BatteryManager.class);
            return battery==null?-1:battery.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY);
        }
        @JavascriptInterface public void setThemeColor(String color){if(color!=null&&color.matches("#[0-9a-fA-F]{6}"))runOnUiThread(()->{int value=Color.parseColor(color);if(Build.VERSION.SDK_INT>=35&&web!=null&&web.getParent() instanceof View)((View)web.getParent()).setBackgroundColor(value);getWindow().setStatusBarColor(value);getWindow().setNavigationBarColor(value);if(startup!=null)startup.matchBackground(value);View decor=getWindow().getDecorView();int flags=decor.getSystemUiVisibility(),light=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;boolean bright=(Color.red(value)*.2126+Color.green(value)*.7152+Color.blue(value)*.0722)>152;decor.setSystemUiVisibility(bright?flags|light:flags&~light);});}


        @JavascriptInterface public void setEffectsVolume(int percent){
            effectsGain=Math.max(0,Math.min(100,percent))/100f;
        }
        @JavascriptInterface public int navigationSound(String name,double rate){
            if(!("move".equals(name)||"page".equals(name))||!(rate>=.8&&rate<=1.2))return 0;
            return playCue(name,(float)rate);
        }
        @JavascriptInterface public int sendaiSound(String name){
            Integer id=soundIds.get(name);
            SoundPool pool=sounds;
            if(pool==null||id==null||!loadedSounds.contains(id))return 0;
            float level=effectsGain*("move".equals(name)?.095f:.16f);
            return pool.play(id,level,level,1,0,"back".equals(name)?.90f:1.06f);
        }
        private int playCue(String name,float rate){
            Integer id=soundIds.get(name);SoundPool pool=sounds;
            if(pool==null||id==null||!loadedSounds.contains(id))return 0;
            float level=effectsGain*(("move".equals(name)||name.endsWith("-move"))?.22f:.35f);
            return pool.play(id,level,level,1,0,rate);
        }
        @JavascriptInterface public int sound(String name){
            if("saved".equals(name)||"removed".equals(name)){
                SoundPool pool=sounds;Integer sample=soundIds.get("select");
                if(pool==null||sample==null||!loadedSounds.contains(sample))return 0;
                boolean add="saved".equals(name);
                int stream=pool.play(sample,.24f*effectsGain,.24f*effectsGain,1,0,add?.90f:1.20f);
                directionHandler.postDelayed(()->{
                    if(sounds==pool&&hasWindowFocus())pool.play(sample,.19f*effectsGain,.19f*effectsGain,1,0,add?1.20f:.90f);
                },45);
                return stream;
            }
            return playCue(name,1f);
        }

        @JavascriptInterface public void iconPackCatalog(String pack,String token){worker.execute(()->{JSONObject result=data("token",token);try{result.put("icons",appIconPacks.catalog(pack));}catch(Exception e){try{result.put("error","Could not read this pack’s icon catalog.");}catch(Exception ignored){}}emit("iconPackCatalog",result);});}
        @JavascriptInterface public void iconPacks(){worker.execute(()->emit("iconPacks",data("packs",appIconPacks.installed())));}
        @JavascriptInterface public String appsPreferences(){try{return appPreferences().toString();}catch(Exception e){return "[]";}}
        @JavascriptInterface public String appSections(){try{return customAppSections().toString();}catch(Exception e){return "[]";}}
        @JavascriptInterface public String saveAppSections(String raw){try{storeAppSections(new JSONArray(raw));return result(true,"Saved");}catch(Exception e){return result(false,e.getMessage());}}
        @JavascriptInterface public String reorderApps(String raw){try{synchronized(MainActivity.this){JSONArray ids=new JSONArray(raw),list=appPreferences();Map<String,JSONObject> pins=new HashMap<>();for(int i=0;i<list.length();i++){JSONObject a=list.getJSONObject(i);if(a.optBoolean("pinned"))pins.put(a.getString("package"),a);}if(ids.length()!=pins.size())throw new IOException("Pinned apps changed; try again");for(int i=0;i<ids.length();i++){JSONObject a=pins.remove(ids.getString(i));if(a==null)throw new IOException("Invalid pinned order");a.put("order",i);}if(!getPreferences(0).edit().putString("apps",list.toString()).commit())throw new IOException("Could not save order");return result(true,"Saved");}}catch(Exception e){return result(false,e.getMessage());}}
        @JavascriptInterface public String saveApp(String raw){try{storeAppPreference(obj(raw));return result(true,"Saved");}catch(Exception e){return result(false,e.getMessage());}}
        @JavascriptInterface public void pinTick(){
            runOnUiThread(()->{if(web!=null&&web.hasWindowFocus())web.getRootView().performHapticFeedback(android.view.HapticFeedbackConstants.CLOCK_TICK);});
        }
        @JavascriptInterface public void drawerApps(){worker.execute(()->{try{JSONArray list=new JSONArray();Set<String> seen=new HashSet<>();PackageManager pm=getPackageManager();
            for(ResolveInfo r:pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER),0)){if(r.activityInfo==null||!r.activityInfo.exported)continue;String pkg=r.activityInfo.packageName;if(pkg.equals(getPackageName())||!seen.add(pkg))continue;
                JSONObject a=data("package",pkg);a.put("title",r.loadLabel(pm).toString());a.put("isGame",r.activityInfo.applicationInfo.category==ApplicationInfo.CATEGORY_GAME);list.put(a);}
            emit("drawerInstalled",data("apps",list));}catch(Exception e){notice("Could not load installed apps: "+e.getMessage());}});}
        @JavascriptInterface public void launchApp(String pkg){runOnUiThread(()->{try{if(!pkg.matches("[a-zA-Z0-9_.]+"))throw new IOException("Invalid app");Intent intent=getPackageManager().getLaunchIntentForPackage(pkg);if(intent==null)throw new IOException("App is unavailable");startActivity(intent);
            JSONObject a=data("package",pkg);JSONArray list=appPreferences();for(int i=0;i<list.length();i++)if(list.getJSONObject(i).getString("package").equals(pkg))a=list.getJSONObject(i);a.put("lastUsed",System.currentTimeMillis());storeAppPreference(a);emit("appLaunched",data("package",pkg));
        }catch(Exception e){notice("Could not open app: "+e.getMessage());}});}
        @JavascriptInterface public void appInfo(String pkg){runOnUiThread(()->{try{if(!pkg.matches("[a-zA-Z0-9_.]+"))return;startActivity(new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+pkg)));}catch(Exception e){notice("App info is unavailable");}});}
        @JavascriptInterface public boolean isDefaultLauncher(){return isHomeLauncher();}
        @JavascriptInterface public void chooseDefaultLauncher(){runOnUiThread(()->{
            try{if(Build.VERSION.SDK_INT>=29){android.app.role.RoleManager role=getSystemService(android.app.role.RoleManager.class);if(role!=null&&role.isRoleAvailable(android.app.role.RoleManager.ROLE_HOME)&&!role.isRoleHeld(android.app.role.RoleManager.ROLE_HOME)){startActivityForResult(role.createRequestRoleIntent(android.app.role.RoleManager.ROLE_HOME),15);return;}}startActivity(new Intent(android.provider.Settings.ACTION_HOME_SETTINGS));}
            catch(Exception e){try{startActivity(new Intent(android.provider.Settings.ACTION_HOME_SETTINGS));}catch(Exception ignored){notice("Open Android Settings to choose your default home app");}}
        });}
        @JavascriptInterface public void androidSettings(){runOnUiThread(()->{try{startActivity(new Intent(android.provider.Settings.ACTION_SETTINGS));}catch(Exception e){notice("Android Settings is unavailable");}});}
        @JavascriptInterface public String library(){db.migrateBundledCovers();return db.all().toString();}
        @JavascriptInterface public String view(){return getPreferences(0).getString("view","{}");}
        @JavascriptInterface public boolean keyboardVisible(){return keyboardVisible;}
        @JavascriptInterface public void hideKeyboard(){runOnUiThread(()->{if(web!=null)((android.view.inputmethod.InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(web.getWindowToken(),0);});}
        @JavascriptInterface public void showKeyboard(){runOnUiThread(()->{if(web==null)return;if(!web.hasFocus())web.requestFocus();web.post(()->{if(web!=null)((android.view.inputmethod.InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).showSoftInput(web,android.view.inputmethod.InputMethodManager.SHOW_IMPLICIT);});});}
        @JavascriptInterface public void saveView(String value){if(value!=null&&value.length()<=512000)getPreferences(0).edit().putString("view",value).apply();else notice("Could not save settings: navigation history is too large");}
        @JavascriptInterface public String clearRecent(String id){try{JSONObject g=db.get(id);g.put("lastPlayed",0);db.put(g);return result(true,"Saved");}catch(Exception e){return result(false,e.getMessage());}}
        @JavascriptInterface public String favorite(String id,boolean value){try{JSONObject g=db.get(id);g.put("favorite",value);db.put(g);return result(true,"Saved");}catch(Exception e){return result(false,e.getMessage());}}
        @JavascriptInterface public String save(String raw){try{JSONObject g=obj(raw);validate(g);if(g.optString("kind").equals("app")&&g.has("component")){ActivityInfo a=getPackageManager().getActivityInfo(ComponentName.unflattenFromString(g.getString("component")),0);if(!a.exported)throw new IOException("App does not allow launching this screen");}confirmPendingShortcut(g);db.put(g);if(pendingShortcut!=null&&pendingShortcut.optString("id").equals(g.optString("id"))){pendingShortcut=null;pendingPin=null;}return result(true,"Saved");}catch(Exception e){return result(false,e.getMessage());}}
        @JavascriptInterface public boolean canUninstall(String id){try{JSONObject g=db.get(id);return uninstallableRecord(g)&&packageInstalled(g.getString("package"));}catch(Exception e){return false;}}
        @JavascriptInterface public boolean canUninstallApp(String pkg){try{if(pkg==null||!pkg.matches("[a-zA-Z0-9_.]+")||getPackageName().equals(pkg)||!packageInstalled(pkg))return false;ApplicationInfo info=getPackageManager().getApplicationInfo(pkg,0);return (info.flags&ApplicationInfo.FLAG_SYSTEM)==0;}catch(Exception e){return false;}}
        @JavascriptInterface public void uninstallApp(String pkg){runOnUiThread(()->{try{if(!canUninstallApp(pkg))throw new IOException("This app cannot be uninstalled");requestUninstall(pkg);}catch(Exception e){notice("Could not open uninstall: "+e.getMessage());}});}
        @JavascriptInterface public void uninstallGame(String id){runOnUiThread(()->{try{JSONObject g=db.get(id);if(!uninstallableRecord(g)||!packageInstalled(g.getString("package")))throw new IOException("This entry is not an installed Android app");requestUninstall(g.getString("package"));}catch(Exception e){notice("Could not open uninstall: "+e.getMessage());}});}
        private void requestUninstall(String pkg) throws Exception {
            if(!getPreferences(0).getString("pendingUninstall","").isEmpty())throw new IOException("An uninstall request is already pending");
            Intent request=new Intent(Intent.ACTION_UNINSTALL_PACKAGE,Uri.parse("package:"+pkg)).putExtra(Intent.EXTRA_RETURN_RESULT,true);
            if(!getPreferences(0).edit().putString("pendingUninstall",pkg).commit())throw new IOException("Could not save uninstall request");
            try{startActivityForResult(request,UNINSTALL);}catch(Exception e){getPreferences(0).edit().remove("pendingUninstall").commit();throw e;}
        }
        @JavascriptInterface public String remove(String id){try{db.remove(id);return result(true,"Removed from library");}catch(Exception e){return result(false,"Could not remove this entry. Please try again.");}}
        @JavascriptInterface public void launch(String id){runOnUiThread(()->{
            JSONObject g;
            try{g=db.get(id);}catch(Exception e){notice("This game is no longer in the library");return;}
            try{if(g.has("shortcutId"))getSystemService(LauncherApps.class).startShortcut(g.getString("package"),g.getString("shortcutId"),null,null,android.os.Process.myUserHandle());else startActivity(target(g));}
            catch(ActivityNotFoundException e){Log.w("WayfinderLaunch",id,e);emit("launchMissing",data("id",id));return;}
            catch(Exception e){Log.w("WayfinderLaunch",id,e);notice("Could not launch: "+e.getMessage());return;}
            try{g.put("lastPlayed",System.currentTimeMillis());db.put(g);emit("launched",data("id",id));}
            catch(Exception e){Log.w("WayfinderLaunch","Could not record launch",e);}
        });}
        @JavascriptInterface public void installed(){worker.execute(()->{
            JSONArray apps=new JSONArray();
            try{
                PackageManager pm=getPackageManager();Set<String> seen=new HashSet<>();
                List<ResolveInfo> found=pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER),0);
                for(ResolveInfo entry:found){
                    if(entry.activityInfo==null||!entry.activityInfo.exported||entry.activityInfo.packageName.equals(getPackageName()))continue;
                    String component=new ComponentName(entry.activityInfo.packageName,entry.activityInfo.name).flattenToString();
                    // Multiple matching intent filters may return the same launch activity.
                    // Preserve distinct activities, even when they belong to the same package.
                    if(!seen.add(component))continue;
                    JSONObject app=new JSONObject();app.put("title",entry.loadLabel(pm).toString());app.put("package",entry.activityInfo.packageName);
                    app.put("component",component);app.put("isGame",entry.activityInfo.applicationInfo.category==ApplicationInfo.CATEGORY_GAME);apps.put(app);
                }
                emit("installed",data("apps",apps));
            }catch(Exception e){notice("Could not list apps: "+e.getMessage());}
        });}
        @JavascriptInterface public String customFontSettings(){return customFont.settings();}
        @JavascriptInterface public boolean acceptCustomFont(String file){return customFont.accept(file);}
        @JavascriptInterface public void discardCustomFont(String file){customFont.discard(file);}
        @JavascriptInterface public void chooseCustomFont(){runOnUiThread(()->{try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE),FONT);}catch(Exception e){notice("No file picker is available");}});}
        @JavascriptInterface public String backgroundSettings(){return background.settings();}
        @JavascriptInterface public void chooseBackground(){runOnUiThread(()->{try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),16);}catch(Exception e){notice("No image picker is available");}});}
        @JavascriptInterface public void clearBackground(){worker.execute(()->{background.clear();emit("backgroundRemoved",new JSONObject());});}
        @JavascriptInterface public String ambientSettings(){return ambient.settings();}
        @JavascriptInterface public void configureAmbient(boolean enabled,int volume){runOnUiThread(()->ambient.configure(enabled,volume));}
        @JavascriptInterface public void selectAmbient(String source){runOnUiThread(()->{ambient.select(source);emit("ambientChanged",new JSONObject());});}
        @JavascriptInterface public void clearAmbient(){runOnUiThread(()->{ambient.clear();emit("ambientChanged",new JSONObject());});}
        @JavascriptInterface public void chooseAmbient(){runOnUiThread(()->{try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("audio/*").addCategory(Intent.CATEGORY_OPENABLE),15);}catch(Exception e){notice("No audio file picker is available");}});}
        @JavascriptInterface public String startupSettings(){return startup.settings();}
        @JavascriptInterface public void configureStartup(boolean enabled,boolean sound){startup.configure(enabled,sound);}
        @JavascriptInterface public void previewStartup(){runOnUiThread(()->{ambient.suspend();startup.play();});}
        @JavascriptInterface public void resetStartup(){runOnUiThread(()->{startup.dismiss();startup.reset();emit("startupChanged",new JSONObject());});}
        @JavascriptInterface public void chooseStartup(){runOnUiThread(()->{try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("video/*").addCategory(Intent.CATEGORY_OPENABLE),14);}catch(Exception e){notice("No video picker is available");}});}
        @JavascriptInterface public void chooseCover(String id){runOnUiThread(()->{pickingId=id;Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE);startActivityForResult(i,COVER);});}
        @JavascriptInterface public void backup(){runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/zip").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,"Wayfinder-Backup.zip"),EXPORT));}
        @JavascriptInterface public void restore(){runOnUiThread(()->startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE),IMPORT));}
        @JavascriptInterface public void createShortcut(){runOnUiThread(()->{try{startActivityForResult(Intent.createChooser(new Intent(Intent.ACTION_CREATE_SHORTCUT),"Add a game shortcut"),SHORTCUT);}catch(Exception e){notice("No apps offer shortcut creation on this device");}});}
        @JavascriptInterface public String launchAudit(){JSONArray a=new JSONArray();JSONArray all=db.all();for(int i=0;i<all.length();i++){try{JSONObject g=all.getJSONObject(i);JSONObject r=data("id",g.getString("id"));r.put("title",g.getString("title"));try{if(g.has("shortcutId")){List<ShortcutInfo> shortcuts=getSystemService(LauncherApps.class).getShortcuts(new LauncherApps.ShortcutQuery().setPackage(g.getString("package")).setShortcutIds(Collections.singletonList(g.getString("shortcutId"))).setQueryFlags(LauncherApps.ShortcutQuery.FLAG_MATCH_PINNED),android.os.Process.myUserHandle());r.put("ok",shortcuts!=null&&!shortcuts.isEmpty()&&shortcuts.get(0).isEnabled());r.put("shortcutId",g.getString("shortcutId"));}else{Intent intent=target(g);ActivityInfo info=getPackageManager().getActivityInfo(intent.getComponent(),0);r.put("ok",info.exported&&info.enabled);r.put("component",intent.getComponent().flattenToString());}}catch(Exception e){r.put("ok",false);r.put("error",e.toString());}a.put(r);}catch(Exception ignored){}}return a.toString();}
    }
    @Override protected void onActivityResult(int request,int result,Intent intent){super.onActivityResult(request,result,intent);if(request==UNINSTALL){finishUninstall(true);return;}if(request==FONT){if(result==RESULT_OK&&intent!=null&&intent.getData()!=null){Uri fontUri=intent.getData();worker.execute(()->{try{emit("customFontCandidate",customFont.stage(fontUri));}catch(Exception e){notice("Could not use font: "+e.getMessage());}});}return;}if(result!=RESULT_OK||intent==null){if(request==COVER)emit("coverCanceled",new JSONObject());return;}if(request==14){Uri uri=intent.getData();if(uri!=null)worker.execute(()->{try{startup.importVideo(uri);emit("startupChanged",new JSONObject());notice("Startup video saved");}catch(Exception e){notice("Could not use video: "+e.getMessage());}});return;}
        if(request==16){Uri uri=intent.getData();if(uri!=null)worker.execute(()->{try{background.importImage(uri);emit("backgroundChanged",new JSONObject());notice("Background saved");}catch(Exception e){notice("Could not use background: "+e.getMessage());}});return;}
        if(request==15){Uri audioUri=intent.getData();if(audioUri!=null){notice("Importing background audio…");worker.execute(()->{try{File staged=ambient.stage(audioUri);String name=ambient.name(audioUri);runOnUiThread(()->{ambient.accept(staged,name);emit("ambientChanged",new JSONObject());notice("Background audio saved");});}catch(Exception e){notice("Could not use audio: "+e.getMessage());}});}return;}
        if(request==SHORTCUT){captureShortcut(intent);return;}Uri uri=intent.getData();if(uri==null)return;
        if(request==COVER){final String id=pickingId;worker.execute(()->{try{byte[] raw=bytes(getContentResolver().openInputStream(uri),32000000);if(id.startsWith("artwork_")){JSONObject event=data("session",id.substring(8));event.put("image",artwork.importBytes(raw));emit("artworkImage",event);return;}BitmapFactory.Options opts=new BitmapFactory.Options();opts.inJustDecodeBounds=true;BitmapFactory.decodeByteArray(raw,0,raw.length,opts);if(opts.outWidth<=0||opts.outHeight<=0)throw new IOException("Choose a supported image");int sample=1;while(Math.max(opts.outWidth,opts.outHeight)/sample>1800)sample*=2;opts.inJustDecodeBounds=false;opts.inSampleSize=sample;Bitmap b=BitmapFactory.decodeByteArray(raw,0,raw.length,opts);if(b==null)throw new IOException("Could not read image");String name=UUID.randomUUID()+".jpg";try(FileOutputStream f=new FileOutputStream(new File(covers,name))){b.compress(Bitmap.CompressFormat.JPEG,93,f);}b.recycle();JSONObject event=data("id",id);event.put("image","user/"+name);emit("cover",event);}catch(Exception e){if(id.startsWith("artwork_")){JSONObject event=data("session",id.substring(8));try{event.put("message","Could not read this image. Choose another file.");}catch(Exception ignored){}emit("artworkError",event);}else notice("Could not select cover: "+e.getMessage());}});}
        else if(request==EXPORT)worker.execute(()->exportZip(uri));else if(request==IMPORT)worker.execute(()->importZip(uri));
    }
    private long directoryBytes(File file){if(file.isFile())return file.length();long total=0;File[] children=file.listFiles();if(children!=null)for(File child:children)total+=directoryBytes(child);return total;}
    private void exportZip(Uri uri){
        notice("Creating backup…");
        try(ZipOutputStream zip=new ZipOutputStream(getContentResolver().openOutputStream(uri))){
            JSONArray records=db.all(),apps=appPreferences(),sections=customAppSections(),categoryArt=categoryArtwork();
            Map<String,String> bundled=new LinkedHashMap<>();Set<String> custom=new LinkedHashSet<>();
            for(int i=0;i<records.length();i++){
                JSONObject game=records.getJSONObject(i);String image=game.getString("image");
                if(image.startsWith("art/")){
                    String portable=bundled.get(image);if(portable==null){portable="user/backup-"+UUID.randomUUID()+".jpg";bundled.put(image,portable);}
                    game.put("image",portable);
                }else if(image.startsWith("user/"))custom.add(image);
            }
            for(int i=0;i<apps.length();i++){String image=apps.getJSONObject(i).optString("image");if(image.startsWith("user/"))custom.add(image);}
            for(int i=0;i<categoryArt.length();i++){String image=categoryArt.getJSONObject(i).getString("image");if(image.startsWith("user/"))custom.add(image);}
            JSONObject backup=data("format","portal-library");backup.put("categoryArtwork",categoryArt);backup.put("version",3);backup.put("games",records);backup.put("apps",apps);backup.put("appSections",sections);backup.put("categoryOrder",new JSONArray(db.order()));
            zip.putNextEntry(new ZipEntry("library.json"));zip.write(backup.toString().getBytes(StandardCharsets.UTF_8));zip.closeEntry();
            for(Map.Entry<String,String> image:bundled.entrySet()){
                zip.putNextEntry(new ZipEntry(image.getValue()));try(InputStream in=getAssets().open("www/"+image.getKey())){byte[] buffer=new byte[32768];int n;while((n=in.read(buffer))!=-1)zip.write(buffer,0,n);}zip.closeEntry();
            }
            for(String image:custom){zip.putNextEntry(new ZipEntry(image));Files.copy(new File(covers,image.substring(5)).toPath(),zip);zip.closeEntry();}
        }catch(Exception e){notice("Backup failed: "+e.getMessage());return;}
        getPreferences(0).edit().putLong("lastSuccessfulBackup",System.currentTimeMillis()).apply();
        emit("backupCompleted",data("ok",true));
        notice("Backup saved, including your edits and cover artwork");
    }
    private void importZip(Uri uri){if(restoreBusy){notice("Finish or cancel the current restore first");return;}restoreBusy=true;notice("Checking backup…");File stage=new File(getCacheDir(),"restore-"+UUID.randomUUID());stage.mkdirs();try(ZipInputStream zip=new ZipInputStream(getContentResolver().openInputStream(uri))){JSONArray records=null,apps=null,sections=null,order=null,categoryArt=new JSONArray();ZipEntry entry;int total=0;Set<String> names=new HashSet<>();while((entry=zip.getNextEntry())!=null){String name=entry.getName();if(entry.isDirectory())continue;if(!names.add(name))throw new IOException("Duplicate backup entry");if(!name.equals("library.json")&&!name.matches(USER_ART))throw new IOException("Unexpected backup file");ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[32768];int n,count=0;while((n=zip.read(buf))!=-1){count+=n;total+=n;if(count>16000000||total>512000000)throw new IOException("Backup exceeds size limit");out.write(buf,0,n);}if(name.equals("library.json")){JSONObject backup=obj(out.toString("UTF-8"));int version=backup.optInt("version");if(!backup.optString("format").equals("portal-library")||(version!=1&&version!=2&&version!=3))throw new IOException("Unsupported backup format");records=backup.getJSONArray("games");apps=backup.optJSONArray("apps");sections=backup.optJSONArray("appSections");if(backup.has("categoryArtwork"))categoryArt=backup.getJSONArray("categoryArtwork");if(backup.has("categoryOrder")){order=backup.getJSONArray("categoryOrder");validateCategoryOrder(order);}if(version>=2&&apps==null)throw new IOException("Missing app preferences");if(version>=3&&sections==null)throw new IOException("Missing app sections");}else{File imageFile=new File(stage,name.substring(5));try(FileOutputStream f=new FileOutputStream(imageFile)){out.writeTo(f);}BitmapFactory.Options imageBounds=new BitmapFactory.Options();imageBounds.inJustDecodeBounds=true;BitmapFactory.decodeFile(imageFile.getPath(),imageBounds);if(imageBounds.outWidth<=0||imageBounds.outHeight<=0)throw new IOException("Backup contains unreadable artwork");}}
        if(records==null||records.length()>20000)throw new IOException("No valid library in backup");Set<String> ids=new HashSet<>();for(int i=0;i<records.length();i++){JSONObject g=records.getJSONObject(i);validate(g);if(!ids.add(g.getString("id")))throw new IOException("Duplicate game ID");String image=g.getString("image");if(image.startsWith("user/")&&!new File(stage,image.substring(5)).isFile())throw new IOException("Missing custom cover");if(image.startsWith("art/"))try(InputStream in=getAssets().open("www/"+image)){} }
        if(sections!=null)validateAppSections(sections);if(apps!=null){validateAppPreferences(apps,sections==null?customAppSections():sections);for(int i=0;i<apps.length();i++){String image=apps.getJSONObject(i).optString("image");if(!image.isEmpty()&&!new File(stage,image.substring(5)).isFile())throw new IOException("Missing custom app icon");}}
        validateCategoryArtwork(categoryArt,stage);pendingCategoryArtwork=categoryArt;pendingCategoryOrder=order;pendingAppPreferences=apps;pendingAppSections=sections;pendingImport=records;pendingDir=stage;final int count=records.length();runOnUiThread(()->{if(isFinishing()||isDestroyed()){clearStage();return;}new AlertDialog.Builder(this).setTitle("Restore library?").setMessage("Replace this library with the "+count+" games in the backup? "+(pendingAppPreferences!=null?"App pins, sections, appearance and app history will also be restored. ":"")+"Your installed games and their save data are not changed.").setNegativeButton("Cancel",(d,w)->clearStage()).setOnCancelListener(d->clearStage()).setPositiveButton("Restore",(d,w)->worker.execute(this::completeRestore)).show();});
    }catch(Exception e){File[] fs=stage.listFiles();if(fs!=null)for(File f:fs)f.delete();stage.delete();restoreBusy=false;notice("Could not restore: "+e.getMessage());}}
    private byte[] fileDigest(File file) throws Exception {
        java.security.MessageDigest digest=java.security.MessageDigest.getInstance("SHA-256");
        try(InputStream in=new FileInputStream(file)){byte[] buffer=new byte[32768];int n;while((n=in.read(buffer))!=-1)digest.update(buffer,0,n);}
        return digest.digest();
    }
    private void completeRestore(){
        List<File> created=new ArrayList<>();boolean complete=false;
        try{
            if(pendingImport==null||pendingDir==null)throw new IOException("No backup is waiting to be restored");
            JSONArray records=new JSONArray(pendingImport.toString()),apps=pendingAppPreferences==null?null:new JSONArray(pendingAppPreferences.toString()),sections=pendingAppSections==null?null:new JSONArray(pendingAppSections.toString());
            JSONArray categoryArt=pendingCategoryArtwork==null?new JSONArray():new JSONArray(pendingCategoryArtwork.toString());
            Map<String,String> remapped=new HashMap<>();
            for(JSONArray list:new JSONArray[]{records,apps,categoryArt}){
                if(list==null)continue;
                for(int i=0;i<list.length();i++){
                    JSONObject entry=list.getJSONObject(i);String image=entry.optString("image");if(!image.startsWith("user/"))continue;
                    String next=remapped.get(image);
                    if(next==null){
                        File source=new File(pendingDir,image.substring(5)),existing=new File(covers,image.substring(5));
                        if(existing.isFile()&&existing.length()==source.length()&&java.security.MessageDigest.isEqual(fileDigest(existing),fileDigest(source)))next=image;
                        else{File destination=new File(covers,UUID.randomUUID()+(pngCover(image)?".png":".jpg"));created.add(destination);
                            Files.copy(source.toPath(),destination.toPath());next="user/"+destination.getName();}
                        remapped.put(image,next);
                    }
                    entry.put("image",next);
                }
            }
            db.replace(records,apps,pendingCategoryOrder,sections,categoryArt);complete=true;emit("restored",new JSONObject());
        }catch(Exception e){notice("Restore failed: "+e.getMessage());}
        finally{if(!complete)for(File file:created)file.delete();clearStage();}
    }
    private void clearStage(){if(pendingDir!=null){File[] f=pendingDir.listFiles();if(f!=null)for(File x:f)x.delete();pendingDir.delete();}pendingDir=null;pendingImport=null;pendingCategoryArtwork=null;pendingAppPreferences=null;pendingAppSections=null;pendingCategoryOrder=null;restoreBusy=false;}
    private JSONArray categoryArtwork() throws Exception {
        JSONArray result=new JSONArray();JSONObject state=obj(getPreferences(0).getString("view","{}")).optJSONObject("portland");
        JSONArray pairs=state==null?null:state.optJSONArray("art");Set<String> categories=new HashSet<>();JSONArray records=db.all();
        for(int i=0;i<records.length();i++)categories.add(records.getJSONObject(i).getString("genre"));
        if(pairs!=null)for(int i=0;i<pairs.length();i++){JSONArray pair=pairs.getJSONArray(i);if(categories.contains(pair.getString(0)))result.put(new JSONObject().put("name",pair.getString(0)).put("image",pair.getString(1)));}
        validateCategoryArtwork(result,covers);return result;
    }
    private void validateCategoryArtwork(JSONArray list,File directory) throws Exception {
        if(list.length()>20000)throw new IOException("Too many category illustrations");Set<String> names=new HashSet<>();
        for(int i=0;i<list.length();i++){JSONObject art=list.getJSONObject(i);String name=art.getString("name"),image=art.getString("image");
            if(name.trim().isEmpty()||name.length()>100||!names.add(name))throw new IOException("Invalid category illustration");
            if(image.matches(USER_ART)){if(!new File(directory,image.substring(5)).isFile())throw new IOException("Missing category illustration");}
            else if(!image.equals("covers")){if(!image.matches("[a-z-]{1,50}"))throw new IOException("Invalid category illustration");try(InputStream in=getAssets().open("www/portland/"+image+".webp")){} }
        }
    }
    private synchronized JSONArray appPreferences() throws JSONException {return new JSONArray(getPreferences(0).getString("apps","[]"));}
    private JSONArray builtInAppSections() throws JSONException {
        JSONArray sections=new JSONArray();String[][] values={{"news","News","Stay informed","newspaper"},{"media","Media","Watch, listen, explore","film-reel"},{"social","Social","Keep in touch","chats"},{"tools","Tools","Get things done","wrench"},{"system","System","Configure and customize","gear"}};
        for(String[] value:values)sections.put(new JSONObject().put("id",value[0]).put("name",value[1]).put("note",value[2]).put("icon",value[3]));return sections;
    }
    private synchronized JSONArray customAppSections() throws JSONException {return new JSONArray(getPreferences(0).getString("appSections","[]"));}
    private JSONArray allAppSections() throws Exception {JSONArray all=builtInAppSections(),custom=customAppSections();validateAppSections(custom);for(int i=0;i<custom.length();i++)if(custom.getJSONObject(i).getString("id").startsWith("custom_"))all.put(custom.getJSONObject(i));return all;}
    private void validateAppSections(JSONArray list) throws Exception {
        if(list.length()>25)throw new IOException("Too many app sections");int customCount=0;Set<String> ids=new HashSet<>(),names=new HashSet<>();for(int i=0;i<builtInAppSections().length();i++)names.add(builtInAppSections().getJSONObject(i).getString("name").toLowerCase(Locale.ROOT));
        Set<String> icons=new HashSet<>(Arrays.asList("newspaper","film-reel","chats","wrench","gear","game-controller","joystick","desktop-tower","monitor-play","puzzle-piece","cloud-arrow-down","book-open","briefcase","shopping-cart","airplane","palette"));
        for(int i=0;i<list.length();i++){JSONObject section=list.getJSONObject(i);String sectionId=section.getString("id");if(section.has("order")&&(section.optInt("order",-1)<0||section.optInt("order",-1)>100))throw new IOException("Invalid app section order");if(Arrays.asList("news","media","social","tools","system").contains(sectionId)){if(!ids.add(sectionId)||!section.optString("color").matches("#[0-9a-fA-F]{6}"))throw new IOException("Invalid built-in section color");continue;}if(++customCount>20)throw new IOException("Too many custom app sections");String id=sectionId,name=section.getString("name").trim(),note=section.optString("note").trim(),icon=section.getString("icon");if(!id.matches("custom_[a-zA-Z0-9_-]{1,80}")||!ids.add(id)||name.isEmpty()||name.length()>40||note.length()>80||!names.add(name.toLowerCase(Locale.ROOT))||!icons.contains(icon)||(section.has("color")&&!section.optString("color").matches("#[0-9a-fA-F]{6}")))throw new IOException("Invalid custom app section");}
    }
    private Set<String> appSectionIds(JSONArray custom) throws Exception {validateAppSections(custom);Set<String> ids=new HashSet<>(Arrays.asList("auto","news","media","social","tools","system"));for(int i=0;i<custom.length();i++)ids.add(custom.getJSONObject(i).getString("id"));return ids;}
    private JSONArray appSectionLabels() throws Exception {JSONArray labels=new JSONArray(),sections=allAppSections();for(int i=0;i<sections.length();i++){JSONObject section=sections.getJSONObject(i);String label=section.getString("name"),note=section.optString("note");labels.put(note.isEmpty()?label:label+" — "+note);}return labels;}
    private String appSectionIdForLabel(String label) throws Exception {JSONArray labels=appSectionLabels(),sections=allAppSections();for(int i=0;i<labels.length();i++)if(labels.getString(i).equals(label))return sections.getJSONObject(i).getString("id");throw new IOException("Gemini returned an unavailable app section.");}
    private synchronized void storeAppSections(JSONArray sections) throws Exception {
        validateAppSections(sections);Set<String> allowed=appSectionIds(sections);JSONArray apps=appPreferences();for(int i=0;i<apps.length();i++){JSONObject app=apps.getJSONObject(i);if(!allowed.contains(app.optString("section","auto")))app.put("section","auto");}validateAppPreferences(apps,sections);
        if(!getPreferences(0).edit().putString("appSections",sections.toString()).putString("apps",apps.toString()).commit())throw new IOException("Could not save app sections");
    }
    private void validateAppPreferences(JSONArray list) throws Exception {validateAppPreferences(list,customAppSections());}
    private void validateAppPreferences(JSONArray list,JSONArray sections) throws Exception {
        Set<String> allowedSections=appSectionIds(sections);
        if(list.length()>20000)throw new IOException("Too many app preferences");Set<String> seen=new HashSet<>();
        for(int i=0;i<list.length();i++){JSONObject a=list.getJSONObject(i);String pkg=a.getString("package"),image=a.optString("image");
            if(a.has("packIcon")){JSONObject chosen=a.getJSONObject("packIcon");if(!chosen.optString("pack").matches("[a-zA-Z0-9_.]+")||!chosen.optString("name").matches("[a-zA-Z0-9_]+"))throw new IOException("Invalid pack icon");}
            if(!pkg.matches("[a-zA-Z0-9_.]+")||!seen.add(pkg)||a.optString("title").length()>250||(!image.isEmpty()&&!image.matches(USER_ART)))throw new IOException("Invalid app appearance");
            if(!allowedSections.contains(a.optString("section","auto")))throw new IOException("Invalid app section");
            if(!Arrays.asList("auto","app","game").contains(a.optString("classification","auto")))throw new IOException("Invalid app classification");
        }
    }
    private synchronized void storeAppPreference(JSONObject value) throws Exception {
        JSONArray old=appPreferences(),next=new JSONArray();boolean found=false;
        for(int i=0;i<old.length();i++){JSONObject a=old.getJSONObject(i);if(a.getString("package").equals(value.getString("package"))){next.put(value);found=true;}else next.put(a);}
        if(!found)next.put(value);validateAppPreferences(next);if(!getPreferences(0).edit().putString("apps",next.toString()).commit())throw new IOException("Could not save app preferences");
    }
    // Android owns the shortcut's intent stack; launch by its stable publisher ID.
    private void receivePinnedShortcut(Intent intent){
        if(intent==null||!LauncherApps.ACTION_CONFIRM_PIN_SHORTCUT.equals(intent.getAction()))return;
        setIntent(new Intent(this,MainActivity.class));
        try{
            LauncherApps.PinItemRequest request=getSystemService(LauncherApps.class).getPinItemRequest(intent);
            if(request==null||request.getRequestType()!=LauncherApps.PinItemRequest.REQUEST_TYPE_SHORTCUT||!request.isValid())throw new IOException("This shortcut request has expired. Please add it again from the app.");
            if(pendingPin!=null){notice("Finish or cancel the current shortcut first.");return;}
            ShortcutInfo info=request.getShortcutInfo();
            if(!android.os.Process.myUserHandle().equals(info.getUserHandle()))throw new IOException("Add this shortcut from the current Android profile.");
            String id="pin_"+UUID.nameUUIDFromBytes((info.getPackage()+"\n"+info.getId()).getBytes(StandardCharsets.UTF_8));
            JSONObject game;
            try{game=db.get(id);}catch(Exception absent){game=data("id",id);game.put("title",info.getShortLabel().toString());game.put("genre","Uncategorized");game.put("lastPlayed",0);}
            game.put("kind","shortcut");game.put("package",info.getPackage());game.put("shortcutId",info.getId());
            if(!game.has("image")){
                String image="icon/"+info.getPackage();
                try{Drawable icon=getSystemService(LauncherApps.class).getShortcutIconDrawable(info,320);if(icon!=null)image=saveShortcutIcon(icon);}catch(Exception e){Log.w("WayfinderShortcut","Shortcut icon unavailable",e);}
                game.put("image",image);
            }
            validate(game);pendingPin=request;pendingShortcut=game;
            if(startup!=null)startup.dismiss();
            deliverPendingShortcut();
        }catch(Exception e){notice("Could not add shortcut: "+e.getMessage());}
    }
    private String saveShortcutIcon(Drawable icon) throws IOException {
        int w=icon.getIntrinsicWidth(),h=icon.getIntrinsicHeight();if(w<=0||h<=0){w=h=512;}
        float scale=Math.min(1f,1024f/Math.max(w,h));w=Math.max(1,Math.round(w*scale));h=Math.max(1,Math.round(h*scale));
        Bitmap bitmap=Bitmap.createBitmap(w,h,Bitmap.Config.ARGB_8888);
        String name=UUID.randomUUID()+".jpg";
        try{Canvas canvas=new Canvas(bitmap);canvas.drawColor(Color.BLACK);icon.setBounds(0,0,w,h);icon.draw(canvas);try(FileOutputStream out=new FileOutputStream(new File(covers,name))){if(!bitmap.compress(Bitmap.CompressFormat.JPEG,95,out))throw new IOException("Could not store shortcut icon");}}finally{bitmap.recycle();}
        return "user/"+name;
    }
    private void deliverPendingShortcut(){if(ready&&pendingShortcut!=null)emit("newShortcut",data("game",pendingShortcut));}
    private synchronized void confirmPendingShortcut(JSONObject game) throws Exception {
        if(!game.has("shortcutId"))return;
        JSONObject pending=pendingShortcut;
        if(pending!=null&&pending.optString("id").equals(game.optString("id"))){
            if(!pending.getString("package").equals(game.getString("package"))||!pending.getString("shortcutId").equals(game.getString("shortcutId")))throw new IOException("Shortcut target changed");
            LauncherApps.PinItemRequest request=pendingPin;
            if(request!=null){if(!request.isValid()||!request.accept())throw new IOException("Shortcut request expired. Please add it again from the app.");pendingPin=null;}
        }
    }
    @Override protected void onSaveInstanceState(Bundle state){super.onSaveInstanceState(state);if(pendingPin!=null)state.putParcelable("pinIntent",new Intent(LauncherApps.ACTION_CONFIRM_PIN_SHORTCUT).putExtra(LauncherApps.EXTRA_PIN_ITEM_REQUEST,pendingPin));}
    private void captureShortcut(Intent result){try{Intent target=result.getParcelableExtra(Intent.EXTRA_SHORTCUT_INTENT);String name=result.getStringExtra(Intent.EXTRA_SHORTCUT_NAME);if(target==null)throw new IOException("No launch target returned");if(target.getComponent()==null){ResolveInfo r=getPackageManager().resolveActivity(target,0);if(r==null)throw new IOException("Shortcut target unavailable");target.setComponent(new ComponentName(r.activityInfo.packageName,r.activityInfo.name));}JSONObject g=data("id","new_"+UUID.randomUUID());g.put("title",name==null?"New shortcut":name);g.put("genre","Uncategorized");g.put("kind","shortcut");g.put("package",target.getComponent().getPackageName());g.put("intentUri",target.toUri(0));String image="icon/"+g.getString("package");try{Bitmap bitmap=result.getParcelableExtra(Intent.EXTRA_SHORTCUT_ICON);Drawable icon=null;if(bitmap!=null)icon=new android.graphics.drawable.BitmapDrawable(getResources(),bitmap);else{Intent.ShortcutIconResource resource=result.getParcelableExtra(Intent.EXTRA_SHORTCUT_ICON_RESOURCE);if(resource!=null){android.content.res.Resources resources=getPackageManager().getResourcesForApplication(resource.packageName);icon=resources.getDrawable(resources.getIdentifier(resource.resourceName,null,null),null);}}if(icon!=null)image=saveShortcutIcon(icon);}catch(Exception e){Log.w("WayfinderShortcut","Legacy icon unavailable",e);}g.put("image",image);g.put("lastPlayed",0);validate(g);emit("newShortcut",data("game",g));}catch(Exception e){notice("Could not add shortcut: "+e.getMessage());}}
}
