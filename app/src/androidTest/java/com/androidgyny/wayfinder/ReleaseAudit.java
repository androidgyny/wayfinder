package com.androidgyny.wayfinder;

import android.app.Instrumentation;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.net.Uri;
import android.os.Bundle;
import android.os.BatteryManager;
import android.view.KeyEvent;
import org.json.*;
import java.io.*;
import java.lang.reflect.*;
import java.nio.file.Files;
import java.util.*;
import java.util.zip.*;

/** Runs only against the isolated audit application ID. Uses synthetic data. */
public class ReleaseAudit extends Instrumentation {
    private MainActivity activity;
    private Bundle args;
    private final StringBuilder log = new StringBuilder();
    @Override public void onCreate(Bundle args) { this.args=args; start(); }
    private Object call(Object owner,String name,Class<?>[] types,Object... values) throws Exception {
        Method m=owner.getClass().getDeclaredMethod(name,types);m.setAccessible(true);return m.invoke(owner,values);
    }
    private Object field(String name) throws Exception {Field f=MainActivity.class.getDeclaredField(name);f.setAccessible(true);return f.get(activity);}
    private byte[] read(InputStream in) throws Exception {try(InputStream source=in;ByteArrayOutputStream out=new ByteArrayOutputStream()){byte[] b=new byte[8192];int n;while((n=source.read(b))!=-1)out.write(b,0,n);return out.toByteArray();}}
    private String js(String expression) throws Exception {
        java.util.concurrent.CountDownLatch done=new java.util.concurrent.CountDownLatch(1);String[] value={null};android.webkit.WebView web=(android.webkit.WebView)field("web");
        runOnMainSync(()->web.evaluateJavascript(expression,v->{value[0]=v;done.countDown();}));if(!done.await(10,java.util.concurrent.TimeUnit.SECONDS))throw new IOException("WebView did not respond");return value[0];
    }
    private void check(boolean value,String message) {if(!value)throw new AssertionError(message);log.append("PASS ").append(message).append('\n');}
    private JSONArray records() throws Exception {return (JSONArray)call(field("db"),"all",new Class<?>[]{});}
    private void replace(JSONArray games,JSONArray apps,JSONArray order) throws Exception {call(field("db"),"replace",new Class<?>[]{JSONArray.class,JSONArray.class,JSONArray.class},games,apps,order);}
    private void stage(File file) throws Exception {call(activity,"importZip",new Class<?>[]{Uri.class},Uri.fromFile(file));waitForIdleSync();}
    private void cancel() throws Exception {sendKeyDownUpSync(KeyEvent.KEYCODE_BACK);waitForIdleSync();call(activity,"clearStage",new Class<?>[]{});}
    private File zip(String name,JSONObject manifest,byte[] image,String extra) throws Exception {
        File file=new File(activity.getCacheDir(),name);
        try(ZipOutputStream z=new ZipOutputStream(new FileOutputStream(file))){z.putNextEntry(new ZipEntry("library.json"));z.write(manifest.toString().getBytes("UTF-8"));z.closeEntry();if(image!=null){z.putNextEntry(new ZipEntry("user/audit.jpg"));z.write(image);z.closeEntry();}if(extra!=null){z.putNextEntry(new ZipEntry(extra));z.write(1);z.closeEntry();}}return file;
    }
    private void transportAudit() throws Exception {
        final int[] requests={0};final boolean[] malformed={false};
        GeminiCategories client=new GeminiCategories(activity,()->new java.net.HttpURLConnection(new java.net.URL("https://audit.invalid")){
            private final ByteArrayOutputStream payload=new ByteArrayOutputStream();
            public void disconnect(){} public boolean usingProxy(){return false;} public void connect(){}
            public OutputStream getOutputStream(){return payload;}
            public int getResponseCode(){requests[0]++;return requests[0]==1?429:200;}
            public String getHeaderField(String name){return "retry-after".equals(name)?"0":null;}
            public InputStream getInputStream() throws IOException {
                try{JSONObject body=new JSONObject(payload.toString("UTF-8"));JSONObject input=new JSONObject(body.getJSONArray("contents").getJSONObject(0).getJSONArray("parts").getJSONObject(0).getString("text"));
                    if(!body.getJSONObject("generationConfig").getString("responseMimeType").equals("application/json")||body.getJSONObject("generationConfig").getInt("maxOutputTokens")<16000)throw new IOException("Unexpected response configuration");
                    JSONObject output=new JSONObject();JSONArray batch=input.optJSONArray("games");if(batch!=null&&(batch.length()!=1200&&batch.length()!=250))throw new IOException("Expected whole-library request");
                    if(body.getJSONObject("generationConfig").getJSONObject("responseSchema").getJSONObject("properties").has("categories"))output.put("categories",new JSONArray("[\"Generated\"]"));
                    else if(batch!=null){JSONArray assignments=new JSONArray();for(int i=0;i<batch.length();i++)assignments.put(new JSONObject().put("id",batch.getJSONObject(i).getString("id")).put("category_id","c0"));if(malformed[0])assignments.put("c0");output.put("assignments",assignments);}
                    else output.put("category_id","c0");
                    return new ByteArrayInputStream(new JSONObject().put("candidates",new JSONArray().put(new JSONObject().put("finishReason","STOP").put("content",new JSONObject().put("parts",new JSONArray().put(new JSONObject().put("text",output.toString())))))).toString().getBytes(java.nio.charset.StandardCharsets.UTF_8));
                }catch(Exception e){throw new IOException(e);}
            }
        });
        JSONArray many=new JSONArray();for(int i=0;i<1200;i++)many.put(new JSONObject().put("id","batch_"+i).put("title","Synthetic "+i).put("package","audit.batch"+i).put("genre","Existing"));
        final boolean[] waited={false};JSONObject proposal=client.organize(many,true,5,message->{if(message.contains("retrying"))waited[0]=true;});
        check(waited[0]&&requests[0]==3&&proposal.getJSONArray("assignments").length()==1200&&proposal.getJSONArray("assignments").getJSONObject(1199).getString("id").equals("batch_1199"),"native Gemini transport processes whole library, retries 429, maps ordered assignments");
        malformed[0]=true;try{client.organize(many,false,5,message->{});throw new AssertionError("Expected invalid response rejection");}catch(IOException expected){}
        check(true,"native Gemini transport rejects malformed assignment response");
        check(client.suggest("Reader","audit.reader",new JSONArray().put("news")).equals("news"),"native suggestion transport accepts only supplied categories");
        // Exercise the real WebView -> bridge -> worker -> event -> editor path,
        // substituting only HTTPS so the audit cannot contact Gemini.
        Field transport=MainActivity.class.getDeclaredField("gemini");transport.setAccessible(true);Object original=transport.get(activity);
        try{
            transport.set(activity,client);
            int before=records().length();String expected=GeminiCategories.names(records()).getString(0);
            js("reloadLibrary();editGame({...games[0],id:'audit_added',title:'Edited new game',package:'com.android.settings'},true);aiSuggest(false)");
            for(int i=0;i<100&&!"true".equals(js("aiSuggestion===null"));i++)Thread.sleep(50);
            check(JSONObject.quote(expected).equals(js("$('#edit-genre').value"))&&records().length()==before,"Android add-game suggestion returns through bridge without saving prematurely");
            js("$('#edit-form').requestSubmit()");
            check(records().length()==before+1,"Android add-game Save persists the suggested category");
            js("drawerCatalog=[{package:'com.android.settings',title:'Android Settings'}];showDialog('#apps-drawer');editDrawerApp('com.android.settings');$('#appearance-name').value='My utility';aiSuggest(true)");
            for(int i=0;i<100&&!"true".equals(js("aiSuggestion===null"));i++)Thread.sleep(50);
            check("\"news\"".equals(js("$('#appearance-section').value")),"Android app suggestion returns into its separate section field");
            js("$('#app-appearance-form').requestSubmit();hideDialog('#apps-drawer')");
            JSONArray savedApps=new JSONArray(activity.getPreferences(0).getString("apps","[]"));boolean found=false;
            for(int i=0;i<savedApps.length();i++){JSONObject app=savedApps.getJSONObject(i);if(app.optString("package").equals("com.android.settings"))found=app.optString("section").equals("news")&&app.optString("title").equals("My utility");}
            check(found&&records().length()==before+1,"Android app Save preserves edited title and leaves the game library intact");
        }finally{transport.set(activity,original);}
    }
    @SuppressWarnings("unchecked")
    private void aiAudit() throws Exception {
        Object db=field("db");
        // Exercise the actual v2 migration against a separate temporary SQLite database.
        String priorPreference=activity.getPreferences(0).getString("categoryOrder","[]");
        activity.getPreferences(0).edit().putString("categoryOrder","[\"Legacy\"]").commit();
        File file=new File(activity.getCacheDir(),"migration-audit.db");
        android.database.sqlite.SQLiteDatabase migration=android.database.sqlite.SQLiteDatabase.openOrCreateDatabase(file,null);
        try{migration.execSQL("CREATE TABLE games (id TEXT PRIMARY KEY NOT NULL, record TEXT NOT NULL)");
            call(db,"onUpgrade",new Class<?>[]{android.database.sqlite.SQLiteDatabase.class,int.class,int.class},migration,2,3);
            try(android.database.Cursor cursor=migration.rawQuery("SELECT value FROM library_meta WHERE name='categoryOrder'",null)){check(cursor.moveToFirst()&&cursor.getString(0).equals("[\"Legacy\"]"),"v2 category order migrates into SQLite");}
        }finally{migration.close();file.delete();activity.getPreferences(0).edit().putString("categoryOrder",priorPreference).commit();}
        JSONObject one=new JSONObject("{\"id\":\"ai_one\",\"title\":\"First\",\"genre\":\"Alpha\",\"package\":\"audit.shared\",\"image\":\"icon/audit.shared\",\"kind\":\"shortcut\",\"favorite\":true,\"lastPlayed\":123}");
        JSONObject two=new JSONObject(one.toString()).put("id","ai_two").put("title","Second").put("genre","Beta");
        JSONArray source=new JSONArray().put(one).put(two),beforeOrder=new JSONArray("[\"Beta\",\"Alpha\"]");replace(source,null,beforeOrder);
        String before=records().toString();
        JSONArray invalidMoves=new JSONArray().put(new JSONObject().put("id","ai_one").put("from","Alpha").put("to","New")).put(new JSONObject().put("id","ai_two").put("from","Wrong").put("to","New"));
        try{call(db,"categories",new Class<?>[]{JSONObject.class},new JSONObject().put("moves",invalidMoves).put("order",new JSONArray("[\"New\"]")));throw new AssertionError("Expected failure");}catch(InvocationTargetException expected){}
        check(records().toString().equals(before)&&call(db,"order",new Class<?>[]{}).equals(beforeOrder.toString()),"failed category batch rolls back assignments and order");
        Map<String,JSONObject> snapshots=(Map<String,JSONObject>)field("aiSnapshots");
        String fingerprint=(String)call(activity,"aiFingerprint",new Class<?>[]{JSONArray.class,String.class},records(),beforeOrder.toString());
        snapshots.put("audit_request",new JSONObject().put("fingerprint",fingerprint).put("reorganize",true).put("maximum",2));
        JSONArray categories=new JSONArray("[\"New A\",\"New B\"]"),assignments=new JSONArray().put(new JSONObject().put("id","ai_one").put("category","New A")).put(new JSONObject().put("id","ai_two").put("category","New B"));
        JSONObject proposal=new JSONObject().put("request","audit_request").put("categories",categories).put("assignments",assignments).put("order",categories).put("maximum",100);
        JSONObject duplicate=new JSONObject(proposal.toString());duplicate.getJSONArray("assignments").getJSONObject(1).put("id","ai_one");
        try{call(db,"applyAi",new Class<?>[]{JSONObject.class},duplicate);throw new AssertionError("Expected duplicate rejection");}catch(InvocationTargetException expected){}
        check(records().toString().equals(before),"native Apply rejects duplicate IDs without changing records");
        JSONObject tooMany=new JSONObject(proposal.toString()).put("categories",new JSONArray("[\"New A\",\"New B\",\"Extra\"]"));
        try{call(db,"applyAi",new Class<?>[]{JSONObject.class},tooMany);throw new AssertionError("Expected limit rejection");}catch(InvocationTargetException expected){}
        check(records().toString().equals(before),"native Apply enforces original maximum even if client changes it");
        one.put("lastPlayed",456);call(db,"put",new Class<?>[]{JSONObject.class},one);
        call(db,"applyAi",new Class<?>[]{JSONObject.class},proposal);
        JSONArray saved=records();check(saved.getJSONObject(0).getString("genre").equals("New A")&&saved.getJSONObject(1).getString("genre").equals("New B"),"native AI Apply distinguishes shortcuts sharing a package");
        check(saved.getJSONObject(0).getLong("lastPlayed")==456&&saved.getJSONObject(0).getBoolean("favorite"),"AI Apply preserves current play history and favorite");
        check(call(db,"order",new Class<?>[]{}).equals(categories.toString()),"AI assignments and order commit together");
        String sortFingerprint=(String)call(activity,"aiFingerprint",new Class<?>[]{JSONArray.class,String.class},records(),categories.toString());
        snapshots.put("audit_sort",new JSONObject().put("fingerprint",sortFingerprint).put("reorganize",false).put("maximum",2));
        JSONObject sorted=new JSONObject(proposal.toString()).put("request","audit_sort");
        for(JSONObject invalid:new JSONObject[]{new JSONObject(sorted.toString()).put("order",new JSONArray("[\"New B\",\"New A\"]")),new JSONObject(sorted.toString()).put("categories",new JSONArray("[\"Other\",\"New B\"]")),new JSONObject(sorted.toString()).put("assignments",new JSONArray().put(assignments.getJSONObject(0)))}){
            try{call(db,"applyAi",new Class<?>[]{JSONObject.class},invalid);throw new AssertionError("Expected invalid Sort rejection");}catch(InvocationTargetException expected){}
            check(records().toString().equals(saved.toString())&&call(db,"order",new Class<?>[]{}).equals(categories.toString()),"native Sort rejects changed order, new categories, or partial assignments atomically");
        }
        call(db,"applyAi",new Class<?>[]{JSONObject.class},sorted);
        try{call(db,"applyAi",new Class<?>[]{JSONObject.class},sorted);throw new AssertionError("Expected replay rejection");}catch(InvocationTargetException expected){}
        check(!snapshots.containsKey("audit_sort"),"successful native Apply consumes its request and rejects replay");
        String staleFingerprint=(String)call(activity,"aiFingerprint",new Class<?>[]{JSONArray.class,String.class},records(),categories.toString());snapshots.put("audit_stale",new JSONObject().put("fingerprint",staleFingerprint).put("reorganize",true).put("maximum",2));
        JSONObject edited=saved.getJSONObject(0);edited.put("title","Later title");call(db,"put",new Class<?>[]{JSONObject.class},edited);proposal.put("request","audit_stale");
        try{call(db,"applyAi",new Class<?>[]{JSONObject.class},proposal);throw new AssertionError("Expected stale rejection");}catch(InvocationTargetException expected){}
        check(records().getJSONObject(0).getString("title").equals("Later title"),"native Apply rejects stale title snapshot");
        GeminiCategories credentials=(GeminiCategories)field("gemini");credentials.saveKey("AIza_auditOnlyNotARealKey");check(credentials.hasKey()&&!activity.getSharedPreferences("gemini",0).getString("key","").contains("AIza_"),"API key is encrypted using Android Keystore");transportAudit();credentials.saveKey("");snapshots.clear();replace(new JSONArray(),null,new JSONArray());
    }
    private void waitKeyboard(boolean visible) throws Exception {
        String expression="Portal.keyboardVisible()==="+visible+"&&document.body.classList.contains('input-compact')==="+visible;
        for(int i=0;i<60;i++){if("true".equals(js(expression)))return;Thread.sleep(100);}
        throw new AssertionError("Keyboard state did not settle to "+visible+": "+js("JSON.stringify({native:Portal.keyboardVisible(),compact:document.body.classList.contains('input-compact'),height:innerHeight})"));
    }
    private void keyboardAudit() throws Exception {
        for(int i=0;i<100&&(Boolean)call(field("startup"),"active",new Class<?>[]{});i++)Thread.sleep(100);
        String library=records().toString();
        // The first-game screen deliberately hides the dock. Exercise a populated
        // shelf without persisting any synthetic records.
        js("document.activeElement.blur();Portal.hideKeyboard();if(!games.length){games=[{id:'keyboard-test',title:'Test title',genre:'Test',image:'icon/com.android.settings'}];rebuildGenres()}genre=query='';favoritesOnly=false;setPresentation('kyoto');update();");waitKeyboard(false);
        js("$('#search').focus();Portal.showKeyboard();");waitKeyboard(true);
        check(true,"native IME opening enables compact layout");
        js("$('#category-current').focus();");Thread.sleep(350);
        check("true".equals(js("document.body.classList.contains('input-compact')===Portal.keyboardVisible()")),"focus transfer follows actual IME visibility");
        js("Portal.hideKeyboard();");waitKeyboard(false);
        check("true".equals(js("getComputedStyle($('#kyoto-dock')).display!=='none'")),"keyboard dismissal restores controller dock");
        for(boolean hold:new boolean[]{false,true}){
            js("controller('search');Portal.showKeyboard()");waitKeyboard(true);
            settingsKey(KeyEvent.KEYCODE_DPAD_DOWN);
            check("true".equals(js("!!keyboardShelf.picked() && (window.auditPicked=keyboardShelf.picked().id)!=null")),"keyboard result highlighted");
            runOnMainSync(()->activity.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN,KeyEvent.KEYCODE_BUTTON_X)));
            if(hold)Thread.sleep(650);
            runOnMainSync(()->activity.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_UP,KeyEvent.KEYCODE_BUTTON_X)));
            Thread.sleep(300);
            check("true".equals(js(hold?"$('#sendai-side').open && $('#sendai-side')._game.id===window.auditPicked && !$('#editor').open":"$('#editor').open && draft.id===window.auditPicked")),"keyboard result "+(hold?"hold X options":"X edit"));
            js("hideDialog('#editor');hideDialog('#sendai-side');Portal.hideKeyboard()");waitKeyboard(false);
        }
        js("showDialog('#settings-dialog');selectSettingsSection('appearance');$('#settings-save-look').click();$('#preset-name').focus();Portal.showKeyboard();");waitKeyboard(true);Thread.sleep(200);
        check("true".equals(js("(()=>{const r=$('#preset-name').getBoundingClientRect(),d=$('#settings-presets-dialog').getBoundingClientRect();return r.top>=d.top&&r.bottom<=d.bottom&&d.top>=0&&d.bottom<=innerHeight})()")),"real keyboard leaves settings field inside visible dialog");
        js("Portal.hideKeyboard();");waitKeyboard(false);
        js("hideDialog('#settings-presets-dialog');hideDialog('#settings-dialog');");
        js("setPresentation('bath');controller('search');");waitKeyboard(true);
        check("true".equals(js("document.activeElement.id==='search'")),"Bath retains search focus with the IME open");
        js("$('#search').value='NoSuchAuditGame';$('#search').dispatchEvent(new Event('input'));controller('down');");waitKeyboard(false);
        check("true".equals(js("document.activeElement.id==='grid'&&!document.body.classList.contains('search-focused')&&getComputedStyle($('.search')).opacity==='0'")),"Bath dismisses the IME and keeps empty results focused");
        js("controller('search');");waitKeyboard(true);
        js("nativeBack();");waitKeyboard(false);
        check("true".equals(js("!query&&document.activeElement.id!=='search'&&document.activeElement!==document.body")),"Back clears Bath search and returns focus");
        js("games=['One','Two'].map((genre,i)=>({id:'search-'+i,title:'Shelf '+genre,genre,image:'icon/com.android.settings'}));rebuildGenres();setPresentation('kyoto');setGenre('One',false);controller('search');Portal.showKeyboard()");
        waitKeyboard(true);
        js("$('#search').value='Shelf';$('#search').dispatchEvent(new Event('input',{bubbles:true}))");
        for(int i=0;i<60&&!"true".equals(js("query==='Shelf'&&!!$('#keyboard-shelf #search-all-games:not([hidden])')"));i++)Thread.sleep(50);
        check("true".equals(js("filtered.length===1&&searchSummary?.all===2")),"keyboard shows scoped matches with other matches elsewhere");
        settingsKey(KeyEvent.KEYCODE_DPAD_UP);
        check("true".equals(js("$('#search-all-games').classList.contains('ks-picked')")),"Up selects the library-wide search prompt");
        settingsKey(KeyEvent.KEYCODE_BUTTON_X);
        check("true".equals(js("!topDialog()&&librarySearchFocused()")),"X cannot edit a game underneath the prompt");
        settingsKey(KeyEvent.KEYCODE_BUTTON_A);waitKeyboard(false);
        check("true".equals(js("query==='Shelf'&&filtered.length===2&&!genre&&!favoritesOnly")),"A expands the search without losing the query");
        check(library.equals(records().toString()),"keyboard transitions do not mutate library");
    }
    private void appsGridAudit() throws Exception {
        String original=records().toString();
        runOnMainSync(()->{try{call(field("startup"),"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        // Only in-memory fixtures. Never request the device catalog or launch a package.
        js("window.auditAppActions=[];openDrawerApp=a=>auditAppActions.push(a.package);editDrawerApp=p=>auditAppActions.push(p);drawerImage=()=> 'icon/com.android.settings';" +
           "drawerCatalog=Array.from({length:1348},(_,i)=>({package:'audit.app.'+i,title:String.fromCharCode(65+Math.floor(i*26/1348))+' Utility '+String(i).padStart(4,'0')}));" +
           "drawerPreferences=[];drawerView='all';drawerSection='';showDialog('#apps-drawer');renderDrawer();controllerFocus(drawerCards[0])");
        check("1348".equals(js("drawerCards.length")),"continuous Apps grid includes all 1,348 synthetic entries");
        js("window.auditVisible=()=>{const b=document.activeElement,r=b.getBoundingClientRect(),v=$('#drawer-grid').getBoundingClientRect();return b.matches('#drawer-grid .drawer-app')&&r.top>=v.top-1&&r.bottom<=v.bottom+1};");
        check("true".equals(js("(()=>{const {cols,rows}=drawerMetrics();controller('pageDown');return document.activeElement===drawerCards[cols*rows]&&auditVisible()})()")),"Apps trigger advances one visible page");
        js("controllerFocus(drawerCards[0]);drawerJumpStep(1,{})");
        check("true".equals(js("document.activeElement===drawerCards[52]&&auditVisible()")),"Apps letter jump reaches the first B");
        for(String action:new String[]{"activate","edit"}){
            js("controllerFocus(drawerCards[0]);$('#drawer-grid').scrollTop=$('#drawer-grid').scrollHeight;controller('"+action+"')");
            check("true".equals(js("auditAppActions.length===0&&document.activeElement!==drawerCards[0]&&auditVisible()")),action+" after touch scroll focuses a visible app without opening the old one");
            check("true".equals(js("(()=>{const p=document.activeElement.dataset.package;controller('"+action+"');return auditAppActions.length===1&&auditAppActions.pop()===p})()")),action+" on second press uses the visible app");
        }
        js("controller('pageUp');controller('up')");
        check("true".equals(js("auditVisible()&&topDialog().id==='apps-drawer'")),"Apps Up stays in the populated grid");
        js("window.auditPackage=document.activeElement.dataset.package;controller('genreNext');controller('genrePrev')");
        check("true".equals(js("document.activeElement.dataset.package===auditPackage&&auditVisible()")),"Apps remembers the selected package across a tab round trip");
        js("controller('genreNext');controllerFocus($('#app-sections button'));controller('up');controller('right');controller('right');controller('down')");
        check("true".equals(js("drawerView==='recent'&&document.activeElement.dataset.drawerView==='recent'")),"Down activates focused empty Recent tab");
        js("hideDialog('#apps-drawer')");
        check(original.equals(records().toString()),"Apps gestures leave stored games unchanged");
    }
    private String[] registeredLayouts() throws Exception {
        JSONArray options=new JSONArray(js("[...$('#presentation').options].map(o=>o.value)"));
        String[] layouts=new String[options.length()];
        java.util.Set<String> ids=new java.util.HashSet<>();
        for(int i=0;i<layouts.length;i++){
            String id=options.getString(i);
            if(!id.matches("[a-z0-9-]+")||!ids.add(id))throw new AssertionError("Invalid layout: "+id);
            layouts[i]=id;
        }
        check(ids.contains("library"),"testing all "+layouts.length+" registered layouts");
        return layouts;
    }
    private void placementAudit() throws Exception {
        for(int i=0;i<100&&(Boolean)call(field("startup"),"active",new Class<?>[]{});i++)Thread.sleep(100);
        for(int i=0;i<100&&!"true".equals(js("innerHeight>100&&innerWidth>100"));i++)Thread.sleep(100);
        check("true".equals(js("innerHeight>100&&innerWidth>100")),"placement test window is visible");
        String library=records().toString();
        String[] layouts=registeredLayouts();
        for(String layout:layouts){
            js("while(topDialog())nativeBack();document.activeElement.blur();Portal.hideKeyboard()");waitKeyboard(false);
            js("query='';games=Array.from({length:40},(_,i)=>({id:'placement'+i,title:'Audit '+i,genre:'Alpha',image:'icon/com.android.settings'}));rebuildGenres();setPresentation('"+layout+"');genre='';favoritesOnly=false;if(presentation==='ulm')ulmOpen('all');if(presentation==='cambridge')cambridgeOpen('all');update();focusStartupGame();controller('search');var placementField=document.activeElement;placementField.value='absent-title';placementField.dispatchEvent(new Event('input',{bubbles:true}));Portal.showKeyboard()");
            waitKeyboard(true);Thread.sleep(250);
            log.append("IME viewport ").append(layout).append(' ').append(js("JSON.stringify({width:innerWidth,height:innerHeight})")).append('\n');
            check("true".equals(js("(()=>{const f=(presentation==='ulm'?$('#ulm-search'):$('#search')).getBoundingClientRect();return f.top>=0&&f.bottom<=innerHeight&&f.width>40})()")),layout+" real IME search field stays visible");
            check("true".equals(js("(()=>{const p=$(document.body.classList.contains('ks-active')?'.ks-empty':'#grid .search-empty');if(!p||p.hidden)return false;const r=p.getBoundingClientRect(),g=p.parentElement.getBoundingClientRect(),first=p.firstElementChild.getBoundingClientRect();return r.height>0&&r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=g.left-1&&r.right<=g.right+1&&first.top>=r.top-1})()")),layout+" real IME empty message remains in its panel");
            if(layout.equals("bath")||layout.equals("sedona")||layout.equals("milan")||layout.equals("bellevue")){
                js("placementField.value='Audit';placementField.dispatchEvent(new Event('input',{bubbles:true}))");Thread.sleep(250);
                js("controller('down');controller('activate')");waitKeyboard(false);Thread.sleep(250);
                js("for(let i=0;i<7;i++)controller('down')");Thread.sleep(300);
                check("true".equals(js("(()=>{const a=$('#grid .presentation-selected').getBoundingClientRect(),b=$('#grid').getBoundingClientRect();return a.height>=20&&a.top>=b.top-1&&a.bottom<=Math.min(b.bottom,innerHeight)+1})()")),layout+" selected row stays visible after real IME handoff");
            }
        }
        js("document.activeElement.blur();Portal.hideKeyboard()");waitKeyboard(false);
        check(library.equals(records().toString()),"placement audit leaves stored library unchanged");
    }
    private void smokeAudit() throws Exception {
        for(int i=0;i<100&&(Boolean)call(field("startup"),"active",new Class<?>[]{});i++)Thread.sleep(100);
        String before=records().toString();
        js("while(topDialog())nativeBack();query='';genre='';favoritesOnly=false;setPresentation('library');reloadLibrary();controllerFocus(libraryFocusTarget(),true)");
        sendKeyDownUpSync(KeyEvent.KEYCODE_BUTTON_X);Thread.sleep(200);
        check("true".equals(js("$('#editor').open")),"native controller X opens selected game editor");
        sendKeyDownUpSync(KeyEvent.KEYCODE_BUTTON_B);Thread.sleep(200);
        check("false".equals(js("$('#editor').open"))&&before.equals(records().toString()),"native controller B cancels editor without changing library");
        android.webkit.WebView web=(android.webkit.WebView)field("web");
        JSONObject point=new JSONObject(js("(()=>{const r=$('#search').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:innerWidth}})()"));
        int[] location=new int[2];runOnMainSync(()->web.getLocationOnScreen(location));
        float scale=(float)web.getWidth()/(float)point.getDouble("width"),x=location[0]+(float)point.getDouble("x")*scale,y=location[1]+(float)point.getDouble("y")*scale;
        long time=android.os.SystemClock.uptimeMillis();
        android.view.MotionEvent down=android.view.MotionEvent.obtain(time,time,android.view.MotionEvent.ACTION_DOWN,x,y,0),up=android.view.MotionEvent.obtain(time,time+50,android.view.MotionEvent.ACTION_UP,x,y,0);
        try{sendPointerSync(down);sendPointerSync(up);}finally{down.recycle();up.recycle();}
        waitKeyboard(true);sendStringSync("Audit");Thread.sleep(200);
        check("true".equals(js("query==='Audit'&&filtered.length===1")),"native touch and keyboard search find synthetic game");
        js("Portal.hideKeyboard();$('#search').value='';query='';update();");waitKeyboard(false);
        check("true".equals(js("JSON.parse(Portal.launchAudit())[0].ok")),"synthetic launch target resolves");
        js("play('audit')");Thread.sleep(2000);
        check(records().getJSONObject(0).optLong("lastPlayed")>0,"native launch records play history");
        runOnMainSync(()->activity.startActivity(new Intent().setClassName(getTargetContext().getPackageName(),MainActivity.class.getName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)));
        Thread.sleep(500);
        check("true".equals(js("backgroundActive&&!topDialog()")),"return from launched app resumes browsing cleanly");
        String[] layouts=registeredLayouts();
        js("window.auditErrors=[];addEventListener('error',e=>auditErrors.push(e.message))");
        for(int round=0;round<3;round++)for(String layout:layouts)js("setPresentation('"+layout+"');showDialog('#settings-dialog');refreshApplicableAppearanceControls();nativeBack()");
        check("0".equals(js("auditErrors.length")),(layouts.length*3)+" native layout/settings transitions complete without JavaScript errors");
        check(records().length()==1&&records().getJSONObject(0).getBoolean("favorite"),"native smoke preserves synthetic record and favorite");
    }
    private void artworkAudit() throws Exception {
        android.webkit.WebView web=(android.webkit.WebView)field("web");
        JSONObject game=records().getJSONObject(0);String original=game.getString("image");
        Bitmap bitmap=Bitmap.createBitmap(600,900,Bitmap.Config.ARGB_8888);bitmap.eraseColor(0xff3355dd);
        ByteArrayOutputStream out=new ByteArrayOutputStream();bitmap.compress(Bitmap.CompressFormat.JPEG,95,out);bitmap.recycle();
        String image=(String)call(field("artwork"),"save",new Class<?>[]{byte[].class,File.class},out.toByteArray(),field("covers"));
        check(!image.equals(original),"artwork save allocates a fresh URL rather than reusing cached cover");
        game.put("image",image);call(field("db"),"put",new Class<?>[]{JSONObject.class},game);
        js("reloadLibrary();");
        for(int phase=0;phase<2;phase++){
            js("window.auditPixel=null;(()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=1;c.height=1;c.getContext('2d').drawImage(im,0,0,1,1);window.auditPixel=Array.from(c.getContext('2d').getImageData(0,0,1,1).data)};im.onerror=()=>window.auditPixel=[];im.src=games[0].image})()");
            for(int i=0;i<100&&"null".equals(js("window.auditPixel"));i++)Thread.sleep(50);
            JSONArray pixel=new JSONArray(js("window.auditPixel"));
            check(pixel.length()==4&&pixel.getInt(2)>200&&pixel.getInt(0)<70,"new cover renders correct pixels "+(phase==0?"after save":"after WebView reload"));
            if(phase==0){
                js("window.auditReloadPending=true");
                runOnMainSync(web::reload);
                String loaded="!window.auditReloadPending&&document.readyState==='complete'&&typeof restoring!=='undefined'&&!restoring";
                for(int i=0;i<150&&!"true".equals(js(loaded));i++)Thread.sleep(100);
                check("true".equals(js(loaded)),"new document restored before sampling cover pixels");
            }
        }
        check(records().getJSONObject(0).getString("image").equals(image),"new artwork reference persists in SQLite");
    }
    private void tapControl(String selector) throws Exception {
        android.webkit.WebView web=(android.webkit.WebView)field("web");
        JSONObject point=new JSONObject(js("(()=>{const r=document.querySelector("+JSONObject.quote(selector)+").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,width:innerWidth}})()"));
        int[] location=new int[2];runOnMainSync(()->web.getLocationOnScreen(location));
        float scale=(float)web.getWidth()/(float)point.getDouble("width"),x=location[0]+(float)point.getDouble("x")*scale,y=location[1]+(float)point.getDouble("y")*scale;
        long time=android.os.SystemClock.uptimeMillis();
        android.view.MotionEvent down=android.view.MotionEvent.obtain(time,time,android.view.MotionEvent.ACTION_DOWN,x,y,0),up=android.view.MotionEvent.obtain(time,time+50,android.view.MotionEvent.ACTION_UP,x,y,0);
        down.recycle();up.recycle();
        android.view.MotionEvent.PointerProperties finger=new android.view.MotionEvent.PointerProperties();finger.id=0;finger.toolType=android.view.MotionEvent.TOOL_TYPE_FINGER;
        android.view.MotionEvent.PointerCoords pointCoords=new android.view.MotionEvent.PointerCoords();pointCoords.x=x;pointCoords.y=y;pointCoords.pressure=1;pointCoords.size=1;
        down=android.view.MotionEvent.obtain(time,time,android.view.MotionEvent.ACTION_DOWN,1,new android.view.MotionEvent.PointerProperties[]{finger},new android.view.MotionEvent.PointerCoords[]{pointCoords},0,0,1,1,0,0,android.view.InputDevice.SOURCE_TOUCHSCREEN,0);
        up=android.view.MotionEvent.obtain(time,time+50,android.view.MotionEvent.ACTION_UP,1,new android.view.MotionEvent.PointerProperties[]{finger},new android.view.MotionEvent.PointerCoords[]{pointCoords},0,0,1,1,0,0,android.view.InputDevice.SOURCE_TOUCHSCREEN,0);
        try{sendPointerSync(down);sendPointerSync(up);}finally{down.recycle();up.recycle();}
        Thread.sleep(200);
    }
    private void appearanceAudit() throws Exception {
        runOnMainSync(()->{try{call(field("startup"),"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        waitForIdleSync();
        JSONArray choices=new JSONArray(js("Array.from($('#presentation').options,o=>o.value)"));
        js("window.auditAppearanceBefore=appearanceSnapshot();window.auditRestoringBefore=restoring;restoring=true");
        try{
            for(int i=0;i<choices.length();i++){
                String layout=choices.getString(i);
                js("setPresentation('library');setPalette('daylight');setTypography('caslon');"+
                   "setLightAppearance('matte','crisp','bold');setCoverOptions('rounded','dimmed','selected');"+
                   "setCoverGlow(true);setCoverShadow('crisp');setAtmosphere('tidal','underline');"+
                   "setPresentation("+JSONObject.quote(layout)+")");
                waitForIdleSync();
                check("true".equals(js("(()=>{const saved=appearanceSnapshot(),data=document.body.dataset;"+
                    "const keys=['palette','typography','coverBrightness','interfaceContrast','coverGlow','coverBorder','coverCorners','coverShadow','selectionStyle','menuButtons','backdrop'];"+
                    "const expected=['daylight','caslon','dimmed','crisp','true','matte','rounded','crisp','underline','selected','tidal'];"+
                    "return keys.every((k,i)=>{if(String(saved[k])!==expected[i])return false;"+
                    "if(k==='backdrop'&&presentation==='taipei'&&taipeiShelf)return true;"+
                    "const row=$('#'+k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase())).closest('.settings-row');"+
                    "if(row.hidden&&k==='palette'&&presentation==='osaka')return data.palette===(osaka.prefs().sky==='evening'?'midnight':'daylight');"+
                    "return row.hidden?data[k]!==expected[i]:data[k]===expected[i]})&&"+
                    "(data.backdrop!=='flat'||!$('#custom-backdrop').hasAttribute('src'))})()")),layout+" respects appearance controls and retains preferences");
                js("openApps();$('#manage-app-sections').click()");
                for(String selector:new String[]{"#add-app-section","#app-section-editor button[type=submit]"}){
                    check("true".equals(js("(()=>{const b=$("+JSONObject.quote(selector)+"),r=b.getBoundingClientRect();"+
                        "return r.width>0&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))})()")),layout+" Apps button reachable "+selector);
                    if(selector.equals("#add-app-section"))js("$('#add-app-section').click()");
                }
                js("hideDialog('#app-section-editor');hideDialog('#app-section-manager');hideDialog('#apps-drawer')");
            }
        }finally{
            js("applyAppearanceValues(window.auditAppearanceBefore);restoring=window.auditRestoringBefore");
        }
    }

    private void buttonAudit() throws Exception {
        JSONArray original=records();
        runOnMainSync(()->{try{call(field("startup"),"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        waitForIdleSync();
        try{
            check("true".equals(js("typeof Portal.confirmTouch==='undefined'&&!document.querySelector('#pilot-touch')")),"no vibration option or feedback bridge");
            JSONArray choices=new JSONArray(js("Array.from($('#presentation').options,o=>o.value)"));
            for(int i=0;i<choices.length();i++){
                String mode=choices.getString(i);
                js("document.activeElement.blur();query='';genre='';favoritesOnly=false;window.modeForTest="+JSONObject.quote(mode)+";"+
                    "applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation===modeForTest)?.values||appearanceSnapshot());setPresentation(modeForTest);"+
                    "if(presentation==='portland')portlandOpen(null);if(presentation==='taipei')taipeiOpen('all');"+
                    "if(presentation==='cambridge')cambridgeOpen('all','games');if(presentation==='ulm')ulmOpen('all');"+
                    "if(presentation==='prague')pragueOpen('genre:Adventure',true);if(presentation==='vienna')viennaOpen('genre:Adventure',true);"+
                    "if(presentation==='ithaca')ithacaOpen('all');if(presentation==='tacoma'){tacomaPageTo(2);tacomaOpenCategory('Adventure')}"+
                    "if(presentation==='osaka'||presentation==='monterey')libraryOpenSection(0);"+
                    "if(presentation==='dashboard'&&boxer.home)boxerView(false);"+
                    "if(presentation==='seattle')seattleBrowse=true;update();");
                check("true".equals(js("(()=>{const row=$('#grid .game.presentation-selected')||$('#grid .game');if(!row)return false;"+
                    "const r=row.getBoundingClientRect();row.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,isPrimary:true,pointerId:7}));"+
                    "const a=row.getAnimations({subtree:true}).filter(x=>x.id==='layout-press'),face=a[0]?.effect.target;"+
                    "const ok=a.length===1&&a[0].playState==='paused'&&face!==row&&face.offsetWidth>0&&face.offsetHeight>0&&JSON.stringify(r)===JSON.stringify(row.getBoundingClientRect());"+
                    "row.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:7}));return ok&&!row.getAnimations({subtree:true}).some(x=>x.id==='layout-press')})()")),mode+" held face and stable bounds");
            }
            for(String layout:new String[]{"sedona","bath","taipei"}){
                js("query='';genre='';favoritesOnly=false;applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation==='"+layout+"').values);if(presentation==='taipei')taipeiOpen('all');update();window['"+layout+"Select'](0,true)");
                Thread.sleep(350);
                js("window.auditMarks=[];window.markWatcher=new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.classList?.contains('arrival-mark'))auditMarks.push(n.closest('.game').dataset.id)});markWatcher.observe($('#grid'),{subtree:true,childList:true});window['"+layout+"Select'](1,true);window['"+layout+"Select'](2,true)");
                Thread.sleep(500);
                check("true".equals(js("markWatcher.disconnect();auditMarks.length===0&&!$('.arrival-mark')&&$('#grid .presentation-selected')?.dataset.id===presentationId&&document.body.classList.contains('interaction-feedback')")),layout+" keeps the selection steady without a delayed highlight");
            }
            for(String layout:new String[]{"sedona","atlantis","redmond","paloalto"}){
                js("while(topDialog())nativeBack();query='';genre='';favoritesOnly=false;applyAppearanceValues(builtinAppearancePresets.find(p=>p.values.presentation==='"+layout+"').values);update()");
                Thread.sleep(250);
                if(!layout.equals("paloalto")){
                    String star="#"+layout+"-favorite";
                    js("window.auditFavorite=games.find(g=>g.id===presentationId).favorite===true;window.auditSelected=presentationId");
                    tapControl(star);
                    check("true".equals(js("games.find(g=>g.id===auditSelected).favorite===!auditFavorite")),layout+" native touch toggles Favorite once");
                    check("true".equals(js("document.body.dataset.input==='touch'")),layout+" favorite retains touch input mode");
                    if(layout.equals("sedona")){
                        check("true".equals(js("getComputedStyle($('#sedona-favorite')).outlineStyle==='none'")),"Sedona touch has no lingering focus rectangle");
                        js("window.auditStarColor=getComputedStyle($('#sedona-favorite b')).color");
                    }
                    tapControl(star);
                    check("true".equals(js("games.find(g=>g.id===auditSelected).favorite===auditFavorite")),layout+" second tap restores Favorite");
                    if(layout.equals("sedona")){
                        check("true".equals(js("getComputedStyle($('#sedona-favorite b')).color!==auditStarColor")),"Sedona favorite color distinguishes both states");
                        sendKeyDownUpSync(KeyEvent.KEYCODE_BUTTON_A);Thread.sleep(200);
                        check("true".equals(js("document.body.dataset.input==='controller'&&games.find(g=>g.id===auditSelected).favorite===!auditFavorite")),"Sedona native A takes over from touch and toggles once");
                        sendKeyDownUpSync(KeyEvent.KEYCODE_BUTTON_A);Thread.sleep(200);
                    }
                }
                String settingsTarget=layout.equals("paloalto")?"#stack-options":"#settings-button";
                tapControl(settingsTarget);
                if(layout.equals("paloalto")){
                    check("true".equals(js("$('#kyoto-index').open")),"Options opens the Wayfinder menu");
                    js("for(const b of document.querySelectorAll('#kyoto-index button'))if(b.textContent.trim()==='Library settings')b.id='audit-library-settings'");
                    tapControl("#audit-library-settings");
                }
                check("true".equals(js("$('#settings-dialog').open&&$('"+settingsTarget+"').getAnimations().length===0")),layout+" settings opens without lingering button animation");
                sendKeyDownUpSync(KeyEvent.KEYCODE_BUTTON_B);Thread.sleep(200);
                check("true".equals(js("!topDialog()&&document.activeElement===$('"+settingsTarget+"')")),layout+" B closes settings and returns focus");
                js("controllerFocus($('#grid .presentation-selected')||$('#grid .game'),true);openGame(presentationId,document.activeElement)");
                check("true".equals(js("$('#sendai-side').open&&$('#sendai-side').dataset.tab==='game'")),layout+" Game options opens");
                sendKeyDownUpSync(KeyEvent.KEYCODE_BUTTON_B);Thread.sleep(200);
                js("editGame(games.find(g=>g.id===presentationId))");
                check("true".equals(js("$('#editor').open")),layout+" Edit opens");
                js("cancelEditor()");
                check("true".equals(js("!topDialog()&&focusableControl(document.activeElement)")),layout+" cancelling Edit restores usable focus");
            }
            check(records().toString().equals(original.toString()),"button audit leaves library unchanged");
        }finally{replace(original,null,null);js("while(topDialog())nativeBack();reloadLibrary()");}
    }
    // Measure a complete input plus synchronous style/layout in the device WebView.
    // Use only in-memory fixtures. No commands launch an external application.
    private void desktopPerformanceAudit() throws Exception {
        int count=1200;
        if(args.containsKey("size"))count=Integer.parseInt(args.getString("size"));
        check(count>=100&&count<=10000,"desktop fixture size in range");
        js("window.auditErrors=[];addEventListener('error',e=>auditErrors.push(e.message));"+
           "games=Array.from({length:"+count+"},(_,i)=>({id:'test'+i,title:'Game '+(i*499%"+count+"),genre:'Category '+(i%18),favorite:i%5===0,lastPlayed:i%9?0:i,"+
           "image:'data:image/svg+xml,'+encodeURIComponent('<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"200\" height=\"300\"></svg>')}));"+
           "rebuildGenres();sort='az';query='';genre='';favoritesOnly=false;window.desktopSamples={};");
        String[] layouts={"atlantis","redmond","sanfrancisco"};
        for(String layout:layouts){
            js("setPresentation('"+layout+"');libraryOpenSection(0);librarySelectGame(filtered[0]);controller('left');window.desktopSamples={};");
            Thread.sleep(500);
            check("true".equals(js("filtered.length==="+count+"&&sectionIndex()===0")),"all games in "+layout);
            String[] keys={"pageUp","pageDown","down","up","pageUp","right","down","left"};
            String[] labels={"boundary","category","next","previous","all","games","row","sidebar"};
            for(int round=0;round<13;round++){
                for(int i=0;i<keys.length;i++){
                    String measurement=js("(()=>{const t=performance.now();controller('"+keys[i]+"');void document.body.offsetHeight;"+
                      "const elapsed=performance.now()-t;const key='"+labels[i]+"';if("+round+">=2)(desktopSamples[key]??=[]).push(elapsed);return librarySections().active})()");
                    boolean all=i==0||i>=4;
                    if(measurement==null||all!=("0".equals(measurement))||Integer.parseInt(measurement)<0){
                        String details=js("(()=>{const n=$('#'+presentation+'-categories');return [presentation,document.activeElement.id||document.activeElement.className,topDialog()?.id,n?.clientHeight,n?.firstElementChild?.offsetHeight,librarySections().active]})()");
                        throw new AssertionError(layout+" expected "+(all?"All games":"another category")+" at "+labels[i]+" round "+round+" (index "+measurement+", state "+details+", held "+field("heldDirection")+")");
                    }
                    Thread.sleep(65);
                }
            }
            String summary=js("(()=>{const result={rows:document.querySelectorAll('#grid .game').length};"+
                "for(const [key,list] of Object.entries(desktopSamples)){list.sort((a,b)=>a-b);result[key]=Math.round(list[5]*10)/10}return result})()");
            log.append("DESKTOP ").append(layout).append(" ").append(count).append(" ").append(summary).append("\n");
            check("true".equals(js("(()=>{controller('right');librarySelectGame(filtered[filtered.length-1]);const row=$('#grid .presentation-selected');"+
               "const b=row.getBoundingClientRect(),g=$('#grid').getBoundingClientRect();return document.activeElement===row&&row.dataset.id===filtered[filtered.length-1].id&&b.bottom<=g.bottom+1&&b.top>=g.top-1})()")),
               layout+" final game visible and focused");
        }
        check("0".equals(js("auditErrors.length")),"desktop navigation without WebView errors");
    }
    private void performanceAudit() throws Exception {
        JSONArray original=records(),order=new JSONArray((String)call(field("db"),"order",new Class<?>[]{}));
        JSONArray many=new JSONArray();
        for(int i=0;i<1200;i++)many.put(new JSONObject(original.getJSONObject(0).toString()).put("id","stress_"+i).put("title","Synthetic game "+i).put("genre","Category "+(i/40)).put("favorite",i%10==0).put("lastPlayed",i));
        try{
            replace(many,null,new JSONArray());js("reloadLibrary();window.auditErrors=[];addEventListener('error',e=>auditErrors.push(e.message))");
            String[] layouts=registeredLayouts();
            long before=android.os.Debug.getPss();JSONArray timings=new JSONArray();
            for(int round=0;round<3;round++)for(String layout:layouts){
                String elapsed=js("(()=>{const start=performance.now();setPresentation('"+layout+"');for(const a of ['right','down','left','up'])controller(a);return performance.now()-start})()");
                timings.put(new JSONObject().put("round",round).put("layout",layout).put("updateMs",Double.parseDouble(elapsed)));
            }
            check("0".equals(js("auditErrors.length")),"1,200-game native library survives "+(layouts.length*3)+" layout changes and "+(layouts.length*12)+" navigation actions");
            check(records().length()==1200,"native performance navigation does not remove records");
            // Outside the timed section, check real WebView scrolling and the
            // appearance sample with the same synthetic library.
            js("setPresentation('oxford');selectPresentation(filtered[1199].id)");
            check("true".equals(js("(()=>{const grid=$('#grid'),row=grid.querySelector('.presentation-selected');"+
                "return grid.querySelectorAll('.game').length<80&&row.dataset.id===filtered[1199].id&&"+
                "row.getBoundingClientRect().bottom<=grid.getBoundingClientRect().bottom+1})()")),"Oxford jumps to the last title without mounting all rows");
            js("setPresentation('prague');pragueOpen('genre:Category 29',true);pragueSelect(pragueCurrent().items[39].id,false,true)");
            check("true".equals(js("(()=>{const list=$('.expanded .prague-list'),row=list.querySelector('.presentation-selected');"+
                "return $('#grid').querySelectorAll('.game').length<300&&row.dataset.id===pragueCurrent().items[39].id&&"+
                "row.getBoundingClientRect().bottom<=list.getBoundingClientRect().bottom+1})()")),"Prague reveals a distant category and its last game");
            js("setPresentation('paloalto');setLightAppearance('matte','soft','regular');showDialog('#settings-dialog');selectSettingsSection('appearance');updateAppearancePreview()");
            for(int i=0;i<50&&!"true".equals(js("$('.appearance-sample img').naturalWidth>0"));i++)Thread.sleep(100);
            check("true".equals(js("(()=>{updateAppearancePreview();const img=$('.appearance-sample img'),actual=$('#paloalto-cover'),"+
                "outer=getComputedStyle($('.appearance-sample-space'),'::before');return img.naturalWidth>0&&img.src===actual.src&&"+
                "outer.boxShadow==='none'&&outer.borderTopWidth==='0px'&&getComputedStyle(img).borderTopWidth===getComputedStyle(actual).borderTopWidth&&"+
                "getComputedStyle(img).boxShadow===getComputedStyle(actual).boxShadow})()")),"Palo Alto preview matches the cover without an extra frame");
            js("hideDialog('#settings-dialog')");
            log.append("METRIC native app PSS KB before=").append(before).append(" after=").append(android.os.Debug.getPss()).append('\n');
            log.append("METRIC native synchronous layout/navigation timings ").append(timings).append('\n');
        }finally{replace(original,null,order);js("reloadLibrary()");}
        check(records().toString().equals(original.toString()),"native performance fixture restores original audit records");
    }
    private void pngAudit() throws Exception {
        check(records().length()==0,"PNG test uses an empty isolated library");
        File dir=(File)field("covers"),png=new File(dir,"png-test.png");
        Bitmap b=Bitmap.createBitmap(600,900,Bitmap.Config.ARGB_8888);
        b.eraseColor(0x80553b7a);
        try(FileOutputStream out=new FileOutputStream(png)){b.compress(Bitmap.CompressFormat.PNG,100,out);}finally{b.recycle();}
        JSONObject game=new JSONObject().put("id","png-test").put("title","PNG fixture").put("genre","Puzzles").put("kind","app")
            .put("package","com.android.settings").put("image","user/png-test.png");
        replace(new JSONArray().put(game),null,null);
        js("reloadLibrary();setPresentation('library');setArtFit('cover');update();window.pngMini=new Image();pngMini.src=listArtwork(games[0].image)");
        for(int i=0;i<70&&!"true".equals(js("pngMini.complete&&$('#grid .game img')?.complete"));i++)Thread.sleep(100);
        check("true".equals(js("$('#grid .game img').naturalWidth===600&&$('#grid .game img').naturalHeight===900")),"PNG cover loads without icon fallback");
        check("true".equals(js("pngMini.naturalWidth===128&&pngMini.naturalHeight===192")),"PNG thumbnail decodes at list size");
        File backup=new File(activity.getCacheDir(),"png-export.zip");
        call(activity,"exportZip",new Class<?>[]{Uri.class},Uri.fromFile(backup));
        byte[] expected=Files.readAllBytes(png.toPath());
        replace(new JSONArray(),null,null);
        check(png.delete(),"clear isolated fixture before restoring");
        stage(backup);check(field("pendingImport")!=null,"PNG export accepted by restore");
        call(activity,"completeRestore",new Class<?>[]{});cancel();
        String restored=records().getJSONObject(0).getString("image");
        check(restored.endsWith(".png")&&java.util.Arrays.equals(expected,Files.readAllBytes(new File(dir,restored.substring(5)).toPath())),"PNG backup retains extension and bytes");
        replace(new JSONArray(),null,null);
    }
    private void coverResetAudit() throws Exception {
        JSONArray original=records();
        try{
            JSONObject g=new JSONObject().put("id","426").put("title","Reset fixture").put("genre","Puzzles").put("kind","app").put("package","com.android.settings").put("image","art/426.jpg").put("favorite",true).put("lastPlayed",123L);
            JSONObject unavailable=new JSONObject(g.toString()).put("id","missing").put("package","audit.not.installed");
            JSONObject custom=new JSONObject(g.toString()).put("id","custom").put("image","user/keep-cover.jpg");
            replace(new JSONArray().put(unavailable).put(custom),null,null);
            String untouched=records().toString();js("reloadLibrary()");
            check(untouched.equals(records().toString()),"repair preserves custom covers and missing-app references");
            replace(new JSONArray().put(g),null,null);
            js("reloadLibrary()");
            JSONObject repaired=records().getJSONObject(0);
            check("icon/com.android.settings".equals(repaired.getString("image")),"missing legacy bundled cover repairs to installed icon");
            check(repaired.getBoolean("favorite")&&repaired.getLong("lastPlayed")==123L,"cover repair preserves favorite and history");
            js("editGame(games[0]);draft.image='user/canceled-test.jpg';$('#reset-cover').click();");
            for(int n=0;n<40&&!"true".equals(js("$('#edit-image').complete&&$('#edit-image').naturalWidth>0"));n++)Thread.sleep(100);
            check("true".equals(js("$('#edit-image').naturalWidth>0&&draft.image==='icon/com.android.settings'")),"reset preview decodes installed app icon");
            js("$('#edit-form').requestSubmit()");
            check("icon/com.android.settings".equals(records().getJSONObject(0).getString("image")),"reset image persists through normal editor save");
            js("editGame(games[0]);");check("true".equals(js("draft.image==='icon/com.android.settings'")),"reopened editor retains reset icon");js("cancelEditor()");
        }finally{replace(original,null,null);js("cancelEditor();reloadLibrary()");}
    }
    private void settingsKey(int code){runOnMainSync(()->{activity.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN,code));activity.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_UP,code));});}
    private void settingsAudit() throws Exception {
        runOnMainSync(()->{try{call(field("startup"),"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        Thread.sleep(500);
        check(activity.hasWindowFocus(),"settings audit has native window focus");
        js("showDialog('#settings-dialog');selectSettingsSection('appearance',true)");
        settingsKey(KeyEvent.KEYCODE_DPAD_DOWN);settingsKey(KeyEvent.KEYCODE_DPAD_DOWN);
        check("\"settings-nav-apps\"".equals(js("document.activeElement.id")),"native D-pad selects Apps settings section: "+js("document.activeElement.id"));
        settingsKey(KeyEvent.KEYCODE_DPAD_RIGHT);
        check("\"app-icon-pack\"".equals(js("document.activeElement.id")),"native Right enters section controls");
        settingsKey(KeyEvent.KEYCODE_BUTTON_B);
        check("\"settings-nav-apps\"".equals(js("document.activeElement.id")),"native B returns to section navigation");
        js("selectSettingsSection('appearance',true);$('#settings-save-look').focus();$('#settings-save-look').click()");
        check("\"settings-presets-dialog\"".equals(js("topDialog().id")),"preset management opens in its own dialog");
        settingsKey(KeyEvent.KEYCODE_BUTTON_B);
        check("\"settings-save-look\"".equals(js("document.activeElement.id")),"closing submenu restores the launching control");
        js("selectSettingsSection('system',true);$('#settings-open-ai').focus();$('#settings-open-ai').click()");
        check("true".equals(js("focusableControl($('#gemini-key'))")),"AI key field is reachable in its submenu");
        settingsKey(KeyEvent.KEYCODE_BUTTON_B);
        check("\"settings-open-ai\"".equals(js("document.activeElement.id")),"AI submenu returns focus to System and help");
        js("selectSettingsSection('sound',true);$('#settings-open-startup').focus();$('#settings-open-startup').click();$('#startup-preview').focus();$('#startup-preview').click()");
        Thread.sleep(300);
        check((Boolean)call(field("startup"),"active",new Class<?>[]{}),"startup preview opens from nested settings submenu");
        runOnMainSync(()->{try{call(field("startup"),"finishPlayback",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        for(int n=0;n<40&&(Boolean)call(field("startup"),"active",new Class<?>[]{});n++)Thread.sleep(50);
        check("true".equals(js("topDialog()?.id==='settings-startup-dialog'&&document.activeElement.id==='startup-preview'")),"startup preview restores submenu and focus");
        settingsKey(KeyEvent.KEYCODE_BUTTON_B);
        check("\"settings-open-startup\"".equals(js("document.activeElement.id")),"startup submenu returns to its parent control");
        js("hideDialog('#settings-dialog')");
    }
    private void startupAudit() throws Exception {
        Object opening=field("startup");
        runOnMainSync(()->{try{call(opening,"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        for(boolean fullscreen:new boolean[]{false,true}){
            runOnMainSync(()->{if(fullscreen)activity.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN);else activity.getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN);});
            for(int cycle=0;cycle<8;cycle++){
                runOnMainSync(()->{try{call(opening,"play",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
                Thread.sleep(100);
                check((Boolean)call(opening,"active",new Class<?>[]{}),"startup overlay active "+fullscreen+"/"+cycle);
                if(android.os.Build.VERSION.SDK_INT<30)check((activity.getWindow().getAttributes().flags&android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN)!=0,"startup hides status bar");
                final boolean finish=cycle%2==0;
                runOnMainSync(()->{try{call(opening,finish?"finishPlayback":"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
                if(finish&&android.os.Build.VERSION.SDK_INT<30){
                    android.webkit.WebView library=(android.webkit.WebView)field("web");
                    for(int n=0;n<80&&library.getVisibility()!=android.view.View.VISIBLE;n++)Thread.sleep(10);
                    check(((activity.getWindow().getAttributes().flags&android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN)!=0)==fullscreen,"startup restores library geometry before the reveal");
                    Field curtain=opening.getClass().getDeclaredField("curtain");
                    curtain.setAccessible(true);
                    android.app.Dialog fade=(android.app.Dialog)curtain.get(opening);
                    if(fade!=null)check(((fade.getWindow().getAttributes().flags&android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN)!=0)==fullscreen,"fade window matches library geometry");
                }
                for(int n=0;n<40&&(Boolean)call(opening,"active",new Class<?>[]{});n++)Thread.sleep(50);
                check(!(Boolean)call(opening,"active",new Class<?>[]{}),"startup transition clears overlay");
                check(((android.webkit.WebView)field("web")).getVisibility()==android.view.View.VISIBLE,"library visible after startup transition");
                if(android.os.Build.VERSION.SDK_INT<30)check(((activity.getWindow().getAttributes().flags&android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN)!=0)==fullscreen,"startup restores prior status bar visibility");
            }
        }
        runOnMainSync(()->activity.getWindow().clearFlags(android.view.WindowManager.LayoutParams.FLAG_FULLSCREEN));
    }
    private void cannesAudit() throws Exception {
        runOnMainSync(()->{try{call(field("startup"),"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        Thread.sleep(400);
        js("window.cannesAuditErrors=[];addEventListener('error',e=>cannesAuditErrors.push(e.message));games=Array.from({length:1200},(_,i)=>({id:'cinema'+i,title:'Feature '+String(i).padStart(4,'0'),genre:'Screen '+i%8,image:'icon/com.android.settings',package:'com.android.settings',kind:'app',favorite:i%7===0}));rebuildGenres();query='';genre='';favoritesOnly=false;applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Now Playing').values);update();cannesSelect(200);window.cannesLaunches=0;window.cannesSavedPlay=play;play=()=>cannesLaunches++;");
        Thread.sleep(500);
        try{
            check("true".equals(js("native.sound('move')>0")),"Cannes navigation sample plays through Android SoundPool");
            check("true".equals(js("cannesOptions.wall==='velvet' && cannesOptions.scale==='feature' && cannesOptions.plaques==='all'")),"Now Playing applies its Cannes defaults");
            for(int direction:new int[]{1,-1}){
                int before=Integer.parseInt(js("filtered.findIndex(g=>g.id===presentationId)"));
                int key=direction>0?KeyEvent.KEYCODE_DPAD_RIGHT:KeyEvent.KEYCODE_DPAD_LEFT;
                runOnMainSync(()->activity.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_DOWN,key)));
                Thread.sleep(4000);
                runOnMainSync(()->activity.dispatchKeyEvent(new KeyEvent(KeyEvent.ACTION_UP,key)));
                Thread.sleep(500);
                int after=Integer.parseInt(js("filtered.findIndex(g=>g.id===presentationId)"));
                check((after-before)*direction>25,"Cannes held D-pad advances continuously in direction "+direction+" (index "+before+" to "+after+", window focused: "+activity.hasWindowFocus()+")");
                Thread.sleep(250);check(after==Integer.parseInt(js("filtered.findIndex(g=>g.id===presentationId)")),"Cannes stops on release");
                check("true".equals(js("document.activeElement?.closest('.game')?.dataset.id===presentationId")),"Cannes focus follows held selection");
            }
            js("cannesSelect(200);cannesLaunches=0");Thread.sleep(500);
            tapControl("#grid [data-id=cinema201]");
            check("0".equals(js("cannesLaunches"))&&"\"cinema201\"".equals(js("presentationId")),"Cannes first tap selects without launching");
            tapControl("#grid [data-id=cinema201]");check("1".equals(js("cannesLaunches")),"Cannes second tap launches exactly once");
            js("cannesLaunches=0;cannesSelect(200)");Thread.sleep(500);
            for(int direction:new int[]{1,-1}){
                int before=Integer.parseInt(js("filtered.findIndex(g=>g.id===presentationId)")),count=Integer.parseInt(js("Math.max(1,Math.min(2,Math.floor($('#grid').clientWidth*.7/cannesPitch)))"));
                swipeCannes(direction,count);Thread.sleep(600);
                int after=Integer.parseInt(js("filtered.findIndex(g=>g.id===presentationId)"));
                check(after-before==direction*count,"Cannes slow drag snaps to the requested number of covers: "+direction+" / "+before+" to "+after+" expected step "+count);
                check("0".equals(js("cannesLaunches")),"Cannes swipe does not launch a game");
            }
            for(String index:new String[]{"0","filtered.length-1"}){
                js("cannesSelect("+index+")");Thread.sleep(500);
                check("true".equals(js("(()=>{const r=$('#grid .presentation-selected .cover').getBoundingClientRect(),g=$('#grid').getBoundingClientRect();return r.left>=g.left+2&&r.right<=g.right-2&&r.top>=g.top+2&&r.bottom<=g.bottom-2})()")),"Cannes complete framed cover visible at boundary "+index);
            }
            settingsKey(KeyEvent.KEYCODE_BUTTON_Y);waitKeyboard(true);Thread.sleep(400);
            check("true".equals(js("document.activeElement.id==='search'")),"Cannes Y opens real keyboard and keeps search focus");
            js("$('#search').value='Feature';$('#search').dispatchEvent(new Event('input',{bubbles:true}))");Thread.sleep(300);
            check("true".equals(js("(()=>{const r=$('#search').getBoundingClientRect(),g=$('#grid').getBoundingClientRect(),s=$('#grid .presentation-selected .cover').getBoundingClientRect();return filtered.length>0&&r.top>=0&&r.bottom<=innerHeight&&s.top>=g.top&&s.bottom<=innerHeight})()")),"Cannes populated search fits above real keyboard");
            js("$('#search').value='No matching title';$('#search').dispatchEvent(new Event('input',{bubbles:true}))");Thread.sleep(300);
            saveAuditScreenshot("cannes-keyboard.png");
            log.append("Empty search bounds: ").append(js("JSON.stringify({height:innerHeight,grid:$('#grid').getBoundingClientRect(),panel:$('#grid .search-empty').getBoundingClientRect()})")).append('\n');
            check("true".equals(js("(()=>{const r=$('#grid .search-empty').getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1})()")),"Cannes empty search fits above real keyboard");
            saveAuditScreenshot("cannes-keyboard.png");
            js("Portal.hideKeyboard();$('#search').blur();query='';$('#search').value='';update();cannesSelect(12)");waitKeyboard(false);Thread.sleep(500);
            saveAuditScreenshot("cannes-device.png");
            check("0".equals(js("cannesAuditErrors.length")),"Cannes device navigation has no JavaScript errors: "+js("JSON.stringify(cannesAuditErrors)"));
        }finally{directionAxis(0,0);js("play=cannesSavedPlay;Portal.hideKeyboard();reloadLibrary()");}
    }
    private void saveAuditScreenshot(String name) throws Exception {
        Bitmap image=getUiAutomation().takeScreenshot();if(image!=null){try(FileOutputStream out=new FileOutputStream(new File(activity.getExternalFilesDir(null),name))){image.compress(Bitmap.CompressFormat.PNG,100,out);}image.recycle();}
    }
    private void swipeCannes(int direction,int count) throws Exception {
        android.webkit.WebView web=(android.webkit.WebView)field("web");
        JSONObject rect=new JSONObject(js("(()=>{const r=$('#grid').getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,width:innerWidth,pitch:cannesPitch}})()"));
        int[] location=new int[2];runOnMainSync(()->web.getLocationOnScreen(location));float scale=web.getWidth()/(float)rect.getDouble("width");
        long start=android.os.SystemClock.uptimeMillis();
        for(int i=0;i<=12;i++){
            android.view.MotionEvent.PointerProperties finger=new android.view.MotionEvent.PointerProperties();finger.id=0;finger.toolType=android.view.MotionEvent.TOOL_TYPE_FINGER;
            android.view.MotionEvent.PointerCoords point=new android.view.MotionEvent.PointerCoords();point.x=location[0]+scale*(float)(rect.getDouble("x")+rect.getDouble("w")*.5+direction*count*rect.getDouble("pitch")*(.5-Math.min(i,11)/11.0));point.y=location[1]+scale*(float)(rect.getDouble("y")+rect.getDouble("h")*.5);point.pressure=1;point.size=1;
            android.view.MotionEvent event=android.view.MotionEvent.obtain(start,android.os.SystemClock.uptimeMillis(),i==0?android.view.MotionEvent.ACTION_DOWN:i==12?android.view.MotionEvent.ACTION_UP:android.view.MotionEvent.ACTION_MOVE,1,new android.view.MotionEvent.PointerProperties[]{finger},new android.view.MotionEvent.PointerCoords[]{point},0,0,1,1,0,0,android.view.InputDevice.SOURCE_TOUCHSCREEN,0);
            try{sendPointerSync(event);}finally{event.recycle();}Thread.sleep(i==11?160:20);
        }
    }
    private void sustainedDirectionAudit() throws Exception {
        JSONArray original=records(),order=new JSONArray((String)call(field("db"),"order",new Class<?>[]{})),many=new JSONArray();
        for(int i=0;i<1200;i++)many.put(new JSONObject(original.getJSONObject(0).toString()).put("id","hold_"+i).put("title",String.format(java.util.Locale.US,"Game %04d",i)).put("genre","Games").put("favorite",false));
        runOnMainSync(()->{try{call(field("startup"),"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        try{
            replace(many,null,new JSONArray());
            js("reloadLibrary();query='';genre='';favoritesOnly=false;sort='az';applyAppearanceValues(builtinAppearancePresets.find(p=>p.name==='Smitchish').values);if(palette!=='graphite')kyotoTheme();update();selectPresentation(filtered[300].id);window.holdErrors=[];addEventListener('error',e=>holdErrors.push(e.message));");
            for(String layout:new String[]{"kyoto","redmond","sanfrancisco","atlantis"}){
            js("setPresentation('"+layout+"');selectPresentation(filtered[300].id)");
            for(int round=0;round<4;round++){
                int before=Integer.parseInt(js("filtered.findIndex(g=>g.id===presentationId)"));directionAxis(layout.equals("kyoto")?(round%2==0?1:-1):0,layout.equals("kyoto")?0:(round%2==0?1:-1));Thread.sleep(4000);directionAxis(0,0);Thread.sleep(250);
                int after=Integer.parseInt(js("filtered.findIndex(g=>g.id===presentationId)"));
                check((round%2==0?after-before:before-after)>30,layout+" sustained hold advances repeatedly through large library, round "+round+" from "+before+" to "+after);
                Thread.sleep(250);check(Integer.parseInt(js("filtered.findIndex(g=>g.id===presentationId)"))==after,layout+" stops after release, round "+round);
                check("true".equals(js("$('#grid .presentation-selected')?.dataset.id===presentationId&&document.activeElement?.closest('.game')?.dataset.id===presentationId")),layout+" visual selection and focus agree");
            }
            }
            check("0".equals(js("holdErrors.length")),"sustained navigation has no JavaScript errors");
        }finally{directionAxis(0,0);replace(original,null,order);js("reloadLibrary()");}
    }
    private void directionAxis(float x,float y){
        runOnMainSync(()->{
            android.view.MotionEvent.PointerProperties prop=new android.view.MotionEvent.PointerProperties();prop.id=0;
            android.view.MotionEvent.PointerCoords coords=new android.view.MotionEvent.PointerCoords();
            coords.setAxisValue(android.view.MotionEvent.AXIS_HAT_X,x);coords.setAxisValue(android.view.MotionEvent.AXIS_HAT_Y,y);
            long now=android.os.SystemClock.uptimeMillis();
            android.view.MotionEvent event=android.view.MotionEvent.obtain(now,now,android.view.MotionEvent.ACTION_MOVE,1,new android.view.MotionEvent.PointerProperties[]{prop},new android.view.MotionEvent.PointerCoords[]{coords},0,0,1,1,-7,0,android.view.InputDevice.SOURCE_JOYSTICK,0);
            activity.onGenericMotionEvent(event);event.recycle();
        });
    }
    private void triggerAudit() throws Exception {
        runOnMainSync(()->{try{call(field("startup"),"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        Thread.sleep(500);
        js("games=Array.from({length:1200},(_,i)=>({id:'g'+i,title:String.fromCharCode(65+Math.floor(i/50))+' Game '+i,genre:'Test'}));sort='az';genre=query='';favoritesOnly=false;setPresentation('sendai');setSendaiOptions({...sendaiDefaults,immersive:'on'});sendaiOpen(0);presentationId=filtered[0].id;sendaiRows();galleryFocus()");
        Thread.sleep(650);
        check("true".equals(js("!document.querySelector('#sendai-battery').hidden && !!document.querySelector('#sendai-time').textContent")),"Sendai clock and battery");
        Intent power=activity.registerReceiver(null,new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        int status=power==null?BatteryManager.BATTERY_STATUS_UNKNOWN:power.getIntExtra(BatteryManager.EXTRA_STATUS,BatteryManager.BATTERY_STATUS_UNKNOWN);
        if(status==BatteryManager.BATTERY_STATUS_CHARGING || status==BatteryManager.BATTERY_STATUS_DISCHARGING || status==BatteryManager.BATTERY_STATUS_NOT_CHARGING){
            boolean charging=status==BatteryManager.BATTERY_STATUS_CHARGING;
            check(Boolean.toString(charging).equals(js("$('#sendai-battery').classList.contains('charging')")),"charging indicator matches Android status "+status);
        }
        check("true".equals(js("$('#battery-level').textContent===Portal.batteryPercent()+'%'")),"default percentage matches Android");
        check(Boolean.TRUE.equals(field("sendaiFullscreen")),"immersive enabled");
        sendKeyDownUpSync(KeyEvent.KEYCODE_BUTTON_R2);waitForIdleSync();
        String tapped=js("filtered.findIndex(g=>g.id===presentationId)");
        check("7".equals(tapped),"single trigger tap pages once, got index "+tapped);
        sendKeySync(new KeyEvent(KeyEvent.ACTION_DOWN,KeyEvent.KEYCODE_BUTTON_R2));
        Thread.sleep(600);
        sendKeySync(new KeyEvent(KeyEvent.ACTION_UP,KeyEvent.KEYCODE_BUTTON_R2));
        int position=Integer.parseInt(js("filtered.findIndex(g=>g.id===presentationId)"));
        check(position>=50 && position%50==0,"letter jump on hold");
        Thread.sleep(450);
        check(Integer.parseInt(js("filtered.findIndex(g=>g.id===presentationId)"))==position,"release stops navigation");
        js("setPresentation('library');focusStartupGame()");
        Thread.sleep(450);
        check(Boolean.FALSE.equals(field("sendaiFullscreen")),"immersive exits on layout change");
        // Alexandria uses the same hold-to-jump behavior as Sendai. Start in
        // section E so a repeated backward jump can cross multiple letters.
        js("librarySelectGame(filtered[200])");
        check("true".equals(js("librarySelectedId()===filtered[200].id && libraryOrder()==='az'")),"Alexandria starts at E");
        sendKeySync(new KeyEvent(KeyEvent.ACTION_DOWN,KeyEvent.KEYCODE_BUTTON_L2));
        // First jump at 420 ms, then a longer pause for a deliberate single step.
        for(int i=0;i<30&&!"true".equals(js("filtered.findIndex(g=>g.id===librarySelectedId())<=100"));i++)Thread.sleep(50);
        boolean badge="true".equals(js("!!$('#library-jump-badge').textContent"));
        sendKeySync(new KeyEvent(KeyEvent.ACTION_UP,KeyEvent.KEYCODE_BUTTON_L2));
        int jumped=Integer.parseInt(js("filtered.findIndex(g=>g.id===librarySelectedId())"));
        check(badge && jumped>=0 && jumped<=100 && jumped%50==0,"held L2 repeats alphabetical jumps outside Sendai");
        Thread.sleep(400);
        check("true".equals(js("!triggerHold && !$('#library-jump-badge').textContent && librarySelectedId()===filtered["+jumped+"].id")),"release stops jumps and clears the badge");
    }
    private void directionAudit() throws Exception {
        runOnMainSync(()->{try{call(field("startup"),"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        Thread.sleep(500);
        js("window.originalController=window.controller;window.directionEvents=[];window.controller=a=>directionEvents.push({a,t:performance.now()})");
        try{
            directionAxis(1,0);Thread.sleep(1550);directionAxis(0,0);Thread.sleep(100);
            JSONArray events=new JSONArray(new JSONTokener(js("JSON.stringify(directionEvents)")).nextValue().toString());
            check(events.length()>=15,"one axis press repeats without additional motion events: "+events+" held="+field("heldDirection")+" ready="+field("ready")+" focus="+activity.hasWindowFocus());
            double early=events.getJSONObject(3).getDouble("t")-events.getJSONObject(2).getDouble("t");
            double late=events.getJSONObject(events.length()-2).getDouble("t")-events.getJSONObject(events.length()-3).getDouble("t");
            check(early>80&&late<95&&late<early,"held axis accelerates from slow to fast repeat");
            int count=events.length();Thread.sleep(250);check(Integer.parseInt(js("directionEvents.length"))==count,"neutral stops axis repeats");
            js("directionEvents=[]");directionAxis(1,0);
            for(int n=0;n<12;n++){Thread.sleep(50);directionAxis(1,0);}
            check(Integer.parseInt(js("directionEvents.length"))>=4,"repeated axis reports do not restart initial delay");
            directionAxis(-1,0);check("\"left\"".equals(js("directionEvents[directionEvents.length-1].a")),"direction reversal responds immediately");
            runOnMainSync(()->activity.onWindowFocusChanged(false));int stopped=Integer.parseInt(js("directionEvents.length"));Thread.sleep(350);
            check(Integer.parseInt(js("directionEvents.length"))==stopped,"focus loss cancels repeats");
            runOnMainSync(()->activity.onWindowFocusChanged(true));
            js("directionEvents=[]");
            runOnMainSync(()->activity.dispatchKeyEvent(new KeyEvent(0,0,KeyEvent.ACTION_DOWN,KeyEvent.KEYCODE_DPAD_RIGHT,0,0,-7,0)));
            directionAxis(1,0);directionAxis(0,0);Thread.sleep(420);
            runOnMainSync(()->activity.dispatchKeyEvent(new KeyEvent(0,0,KeyEvent.ACTION_UP,KeyEvent.KEYCODE_DPAD_RIGHT,0,0,-7,0)));
            int keys=Integer.parseInt(js("directionEvents.length"));check(keys>=2&&keys<=4,"button plus hat input shares one repeat stream");
            Thread.sleep(200);check(Integer.parseInt(js("directionEvents.length"))==keys,"button release stops repeats");
            js("directionEvents=[]");directionAxis(1,0);
            runOnMainSync(()->{try{call(field("startup"),"play",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
            Thread.sleep(600);check(Integer.parseInt(js("directionEvents.length"))==1,"startup preview cancels held navigation behind overlay");
            runOnMainSync(()->{try{call(field("startup"),"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
            js("directionEvents=[]");directionAxis(1,0);
            runOnMainSync(()->{try{((android.hardware.input.InputManager.InputDeviceListener)field("inputDevices")).onInputDeviceRemoved(-7);}catch(Exception e){throw new RuntimeException(e);}});
            Thread.sleep(350);check(Integer.parseInt(js("directionEvents.length"))==1,"controller removal cancels held navigation");

        }finally{directionAxis(0,0);runOnMainSync(()->activity.onWindowFocusChanged(false));js("window.controller=window.originalController");}
    }
    // Exercise the WebView setting and Android decoder together without changing system volume.
    private void ambientAudit() throws Exception {
        Object audio=field("ambient");
        Field playerField=audio.getClass().getDeclaredField("player");
        playerField.setAccessible(true);
        android.content.SharedPreferences prefs=activity.getSharedPreferences("ambient",0);
        String original=prefs.getString("source","august");
        boolean enabled=prefs.getBoolean("enabled",false);
        int volume=prefs.getInt("volume",20);
        try {
            js("$('#ambient-volume').value='0';$('#ambient-enabled').checked=true;configureAmbient()");
            for(String source:new String[]{"august","exploration","leaflight"}){
                js("$('#ambient-source').value='"+source+"';$('#ambient-source').dispatchEvent(new Event('change'))");
                final int[] status=new int[3];
                for(int attempt=0;attempt<50;attempt++){
                    Thread.sleep(180);
                    runOnMainSync(()->{
                        try{
                            android.media.MediaPlayer mp=(android.media.MediaPlayer)playerField.get(audio);
                            if(source.equals(prefs.getString("source",""))&&mp!=null&&mp.isPlaying()){
                                status[0]=mp.getCurrentPosition();
                                status[1]=mp.getDuration();
                                status[2]=mp.isLooping()?1:0;
                            }
                        }catch(Exception e){throw new RuntimeException(e);}
                    });
                    if(status[0]>100)break;
                }
                check(status[0]>100&&status[1]>1000&&status[2]==1&&prefs.getInt("volume",-1)==0,source+" plays on loop at zero volume");
            }
            android.media.MediaPlayer track=(android.media.MediaPlayer)playerField.get(audio);
            runOnMainSync(()->track.seekTo(track.getDuration()-1800,android.media.MediaPlayer.SEEK_CLOSEST));
            Thread.sleep(600);
            int nearEnd=track.getCurrentPosition();
            check(nearEnd>track.getDuration()-3500,"Leaflight reaches the last seconds");
            Thread.sleep(2700);
            check(track.isPlaying()&&track.getCurrentPosition()<5000,"Leaflight wraps to the beginning");
            runOnMainSync(()->{
                try{call(audio,"leave",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}
            });
            Thread.sleep(500);
            check(!track.isPlaying(),"leaving Wayfinder pauses background audio");
            runOnMainSync(()->{
                try{call(audio,"resume",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}
            });
            for(int i=0;i<40&&!track.isPlaying();i++)Thread.sleep(200);
            check(track.isPlaying(),"returning resumes Leaflight");
            js("$('#ambient-enabled').checked=false;configureAmbient()");
            Thread.sleep(450);
            check(!track.isPlaying(),"disabling music stops playback");
        }finally{
            runOnMainSync(()->{
                try{
                    call(audio,"select",new Class<?>[]{String.class},original);
                    call(audio,"configure",new Class<?>[]{boolean.class,int.class},enabled,volume);
                }catch(Exception e){throw new RuntimeException(e);}
            });
        }
    }
    private void openingFitAudit() throws Exception {
        Object opening=field("startup");
        runOnMainSync(()->{try{call(opening,"play",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});
        try{
            Field f=opening.getClass().getDeclaredField("animation");f.setAccessible(true);
            android.webkit.WebView animation=(android.webkit.WebView)f.get(opening);
            check(animation!=null,"built-in opening animation is active");
            // The console grows during the final push. Sample the settled canvas
            // on its own playback clock, even when audio preparation takes longer.
            boolean settled=false;
            for(int i=0;i<100&&!settled;i++){
                java.util.concurrent.CountDownLatch frame=new java.util.concurrent.CountDownLatch(1);
                String[] state={null};
                runOnMainSync(()->animation.evaluateJavascript("typeof lastTime==='number'&&lastTime>=4.2",v->{state[0]=v;frame.countDown();}));
                if(!frame.await(1,java.util.concurrent.TimeUnit.SECONDS))break;
                settled="true".equals(state[0]);
                if(!settled)Thread.sleep(75);
            }
            check(settled,"opening reaches its final framing");
            java.util.concurrent.CountDownLatch done=new java.util.concurrent.CountDownLatch(1);String[] value={null};
            runOnMainSync(()->animation.evaluateJavascript("(()=>{const w=can.width,h=can.height,p=ctx.getImageData(0,0,w,h).data;"+
                    "let left=w,top=h,right=0,bottom=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){"+
                    "if(p[(y*w+x)*4]<155)continue;left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1)}"+
                    "return {left,top,right,bottom,width:w,height:h}})()",v->{value[0]=v;done.countDown();}));
            check(done.await(5,java.util.concurrent.TimeUnit.SECONDS),"opening geometry responds");
            JSONObject r=new JSONObject(value[0]);
            check(r.getDouble("right")-r.getDouble("left")>.88*Math.min(r.getDouble("width"),r.getDouble("height")*16/9),"opening console renders at full size "+r);
            check(r.getDouble("left")>0&&r.getDouble("top")>0&&r.getDouble("right")<r.getDouble("width")&&r.getDouble("bottom")<r.getDouble("height"),"entire opening console fits actual device viewport "+r);
            check(Math.abs(r.getDouble("left")+r.getDouble("right")-r.getDouble("width"))<4,"opening console is horizontally centered");
            Bitmap screenshot=getUiAutomation().takeScreenshot();
            if(screenshot!=null){try(FileOutputStream out=new FileOutputStream(new File(activity.getExternalFilesDir(null),"opening-fit.png"))){screenshot.compress(Bitmap.CompressFormat.PNG,100,out);}screenshot.recycle();}
        }finally{runOnMainSync(()->{try{call(opening,"dismiss",new Class<?>[]{});}catch(Exception e){throw new RuntimeException(e);}});}
    }
    private void aspectSeed() throws Exception {
        String[] categories={"Adventure","Arcade","Action","Puzzles","Racing","Role-playing","Strategy","Platformers","Sports","Rhythm","Simulation","Card games","Board games","Shooters","Exploration","A deliberately long category name for testing"};
        JSONArray order=new JSONArray(),collection=new JSONArray();
        String[] images=new String[categories.length];
        for(int c=0;c<categories.length;c++){
            order.put(categories[c]);
            Bitmap bitmap=Bitmap.createBitmap(400,600,Bitmap.Config.ARGB_8888);
            android.graphics.Canvas canvas=new android.graphics.Canvas(bitmap);
            android.graphics.Paint paint=new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG);
            canvas.drawColor(android.graphics.Color.HSVToColor(new float[]{c*22.5f,.65f,.38f}));
            paint.setColor(android.graphics.Color.HSVToColor(new float[]{(c*22.5f+65)%360,.45f,.9f}));
            canvas.drawCircle(200,240,125,paint);paint.setColor(android.graphics.Color.WHITE);paint.setTextSize(27);
            canvas.drawText("WAYFINDER",35,455,paint);paint.setTextSize(22);canvas.drawText("TEST COLLECTION",35,490,paint);canvas.drawText("SECTION "+(c+1),35,535,paint);
            ByteArrayOutputStream bytes=new ByteArrayOutputStream();bitmap.compress(Bitmap.CompressFormat.PNG,100,bytes);bitmap.recycle();
            images[c]=(String)call(field("artwork"),"save",new Class<?>[]{byte[].class,File.class},bytes.toByteArray(),field("covers"));
        }
        for(int i=0;i<1200;i++)collection.put(new JSONObject().put("id","aspect_"+i).put("title",String.format(Locale.US,"Game %04d",i+1)+(i%17==0?" — An unusually long adventure title for testing":""))
            .put("genre",categories[i%categories.length]).put("image",images[i%categories.length]).put("kind","app").put("package","audit.synthetic.game"+i).put("favorite",i%9==0).put("lastPlayed",i%7==0?1700000000000L+i*1000L:0));
        replace(collection,new JSONArray(),order);js("reloadLibrary();query='';$('#search').value='';update()");
        check(records().length()==1200,"persistent test library: 1200 games across 16 categories with covers, favorites and history");
    }
    @Override public void onStart() {
        Bundle result=new Bundle();int status=0;
        try {
            check(getTargetContext().getPackageName().equals("com.androidgyny.wayfinder.audit"),"isolated package guard");
            activity=(MainActivity)startActivitySync(new Intent().setClassName(getTargetContext().getPackageName(),MainActivity.class.getName()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));waitForIdleSync();
            // Direct axis injection does not count as system user activity. Keep only
            // the isolated audit window awake during sustained-input checks.
            runOnMainSync(()->activity.getWindow().addFlags(android.view.WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON));
            for(int i=0;i<100&&!Boolean.TRUE.equals(field("ready"));i++)Thread.sleep(200);
            check(Boolean.TRUE.equals(field("ready")),"native first launch completes");
            for(int i=0;i<100&&!"true".equals(js("typeof restoring !== 'undefined' && !restoring"));i++)Thread.sleep(100);
            check("true".equals(js("!restoring")),"initial settings restoration completes");
            // The WebView can restore before the activity receives focus. The opening
            // also hides the status bar, temporarily changing the number of rows per page.
            String mode=args.getString("mode","");
            if(java.util.Arrays.asList("desktop-performance","keyboard","direction","triggers","smoke","apps","buttons","settings","placement","sustained","cannes","ambient").contains(mode)){
                Object opening=field("startup");
                for(int i=0;i<150&&((Boolean)call(opening,"active",new Class<?>[]{})||!activity.hasWindowFocus());i++)Thread.sleep(100);
                waitForIdleSync();
                check(activity.hasWindowFocus()&&!(Boolean)call(opening,"active",new Class<?>[]{}),"library has window focus after opening");
            }
            if("desktop-performance".equals(args.getString("mode"))){desktopPerformanceAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("cannes".equals(args.getString("mode"))){cannesAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("opening-fit".equals(args.getString("mode"))){openingFitAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("apps".equals(args.getString("mode"))){appsGridAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("aspect-seed".equals(args.getString("mode"))){aspectSeed();result.putString("stream",log.toString());finish(0,result);return;}
            if("settings".equals(args.getString("mode"))){settingsAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("startup".equals(args.getString("mode"))){startupAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("sustained".equals(args.getString("mode"))){sustainedDirectionAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("png".equals(args.getString("mode"))){pngAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("cover-reset".equals(args.getString("mode"))){coverResetAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("triggers".equals(args.getString("mode"))){triggerAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("ambient".equals(args.getString("mode"))){ambientAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("direction".equals(args.getString("mode"))){directionAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("placement".equals(args.getString("mode"))){placementAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("keyboard".equals(args.getString("mode"))){keyboardAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("artwork".equals(args.getString("mode"))){artworkAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("smoke".equals(args.getString("mode"))){smokeAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("performance".equals(args.getString("mode"))){performanceAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("appearance".equals(args.getString("mode"))){appearanceAudit();result.putString("stream",log.toString());finish(0,result);return;}
            if("buttons".equals(args.getString("mode"))){buttonAudit();result.putString("stream",log.toString());finish(0,result);return;}
            js("window.auditFallback=null;Promise.all(['icon/com.android.settings','app-icon/com.android.settings?pack=missing.pack&drawable=missing'].map(src=>new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);resolve(c.toDataURL())};im.onerror=reject;im.src=src}))).then(v=>window.auditFallback=v[0]===v[1]).catch(()=>window.auditFallback=false)");
            for(int i=0;i<100&&"null".equals(js("window.auditFallback"));i++)Thread.sleep(100);
            check("true".equals(js("window.auditFallback")),"missing icon pack renders identical system fallback");
            if("verify".equals(args.getString("mode"))){
                check(records().length()==1,"library survives APK replacement");
                check(new JSONArray(activity.getPreferences(0).getString("apps","[]")).length()==8,"eight pins survive APK replacement");
                check(activity.getPreferences(0).getString("view","").contains("missing.pack"),"appearance and pack settings survive APK replacement");
            } else {
                check(records().length()==0,"fresh native installation has empty library");
                aiAudit();
                Bitmap b=Bitmap.createBitmap(4,4,Bitmap.Config.ARGB_8888);b.eraseColor(0xff448866);ByteArrayOutputStream out=new ByteArrayOutputStream();b.compress(Bitmap.CompressFormat.JPEG,90,out);b.recycle();byte[] image=out.toByteArray();
                JSONObject game=new JSONObject("{\"id\":\"audit\",\"title\":\"Audit game\",\"genre\":\"Puzzles\",\"package\":\"com.android.settings\",\"image\":\"user/audit.jpg\",\"kind\":\"app\",\"favorite\":true}");
                JSONArray games=new JSONArray().put(game),apps=new JSONArray(),order=new JSONArray("[\"Puzzles\",\"Arcade\"]");
                for(int i=0;i<8;i++)apps.put(new JSONObject().put("package","audit.app"+i).put("title","Custom "+i).put("pinned",true).put("order",i).put("section","social").put("hideFromSections",i==7).put("packIcon",new JSONObject().put("pack","missing.pack").put("name","alternate")));
                apps.getJSONObject(0).put("image","user/audit.jpg");
                JSONArray sections=new JSONArray("[{\"id\":\"custom_emulation\",\"name\":\"Emulation\",\"note\":\"Classic systems\",\"icon\":\"joystick\",\"color\":\"#79bdb4\",\"order\":0},{\"id\":\"news\",\"color\":\"#df92ab\",\"order\":1}]");
                call(activity,"storeAppSections",new Class<?>[]{JSONArray.class},sections);
                apps.getJSONObject(0).put("section","custom_emulation");
                Files.write(new File((File)field("covers"),"audit.jpg").toPath(),image);
                replace(games,apps,order);
                js("appIconPack='missing.pack';lastIconPack='missing.pack';setPalette('midnight');persist();");
                GeminiCategories auditCredentials=(GeminiCategories)field("gemini");auditCredentials.saveKey("AIza_backupAuditOnlyNotARealKey");String encryptedKey=activity.getSharedPreferences("gemini",0).getString("key","");
                File exported=new File(activity.getCacheDir(),"export.zip");call(activity,"exportZip",new Class<?>[]{Uri.class},Uri.fromFile(exported));
                JSONObject manifest;try(ZipFile z=new ZipFile(exported)){manifest=new JSONObject(new String(read(z.getInputStream(z.getEntry("library.json"))),"UTF-8"));check(z.size()==2,"backup deduplicates shared cover and app icon");}
                check(manifest.getJSONArray("apps").length()==8,"backup includes eight pins and named pack icons");
                check(manifest.getInt("version")==3&&manifest.getJSONArray("appSections").toString().equals(sections.toString()),"backup includes custom sections, colors and order");
                check(!manifest.toString().contains("AIza_")&&!manifest.toString().contains(encryptedKey),"library export excludes plaintext and encrypted API credentials");
                String before=records().toString();stage(exported);check(field("pendingImport")!=null,"valid export stages successfully");cancel();check(records().toString().equals(before),"cancel restore preserves library");
                replace(new JSONArray(),new JSONArray(),new JSONArray());call(activity,"storeAppSections",new Class<?>[]{JSONArray.class},new JSONArray());stage(exported);check(field("pendingImport")!=null,"backup stages against empty library");call(activity,"completeRestore",new Class<?>[]{});cancel();
                check(records().length()==1&&new JSONArray(activity.getPreferences(0).getString("apps","[]")).toString().equals(apps.toString()),"round trip restores custom titles, eight pins, section settings and pack overrides");
                check(call(field("db"),"order",new Class<?>[]{}).equals(order.toString()),"category order restored");
                check(activity.getPreferences(0).getString("appSections","[]").equals(sections.toString()),"app sections restored with colors and order");
                JSONObject badSections=new JSONObject(manifest.toString());badSections.getJSONArray("appSections").getJSONObject(0).put("color","invalid");stage(zip("badsections.zip",badSections,image,null));check(field("pendingImport")==null,"invalid section colors rejected before restore");
                call(activity,"storeAppSections",new Class<?>[]{JSONArray.class},new JSONArray());
                check(new JSONArray(activity.getPreferences(0).getString("apps","[]")).getJSONObject(0).getString("section").equals("auto"),"deleting a custom section resets its app assignment");
                call(activity,"storeAppSections",new Class<?>[]{JSONArray.class},sections);replace(games,apps,order);
                check(activity.getSharedPreferences("gemini",0).getString("key","").equals(encryptedKey),"library restore preserves this device's Gemini credential");auditCredentials.saveKey("");
                JSONObject view=new JSONObject(activity.getPreferences(0).getString("view","{}"));
                check(view.optString("palette").equals("midnight")&&view.optString("appIconPack").equals("missing.pack")&&view.optString("lastIconPack").equals("missing.pack"),"library restore preserves existing device appearance");
                check(Arrays.equals(Files.readAllBytes(new File((File)field("covers"),records().getJSONObject(0).getString("image").substring(5)).toPath()),image),"custom artwork bytes survive restore");
                before=records().toString();
                for(File invalid:new File[]{zip("missing.zip",manifest,null,null),zip("traversal.zip",manifest,image,"../escape"),zip("badimage.zip",manifest,new byte[]{1,2,3},null)}){stage(invalid);check(field("pendingImport")==null&&records().toString().equals(before),"rejects "+invalid.getName()+" without changing library");}
                JSONObject malformed=new JSONObject(manifest.toString());malformed.getJSONArray("apps").getJSONObject(0).getJSONObject("packIcon").put("name","../bad");stage(zip("badpack.zip",malformed,image,null));check(field("pendingImport")==null&&records().toString().equals(before),"rejects malformed pack reference atomically");
                JSONObject legacy=new JSONObject().put("format","portal-library").put("version",1).put("games",games);stage(zip("legacy.zip",legacy,image,null));check(field("pendingImport")!=null,"version 1 backup remains accepted");cancel();
                java.util.concurrent.CountDownLatch saved=new java.util.concurrent.CountDownLatch(1);
                android.webkit.WebView web=(android.webkit.WebView)field("web");
                runOnMainSync(()->web.evaluateJavascript("appIconPack='missing.pack';lastIconPack='missing.pack';setPalette('midnight');persist();",value->saved.countDown()));
                check(saved.await(10,java.util.concurrent.TimeUnit.SECONDS),"appearance fixture saved through normal UI path");
                check(activity.getPreferences(0).getString("view","").contains("missing.pack"),"appearance fixture persisted before upgrade");
            }
        } catch(Throwable e) {status=1;log.append(android.util.Log.getStackTraceString(e));}
        result.putString("stream",log.toString());finish(status,result);
    }
}
