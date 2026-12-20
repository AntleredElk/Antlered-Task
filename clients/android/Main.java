package ca.relay.personal;
import android.app.*;
import android.content.*;
import android.os.Bundle;
import android.net.Uri;
import android.webkit.*;
import android.widget.*;
import android.view.*;
import java.io.*;
public class Main extends Activity {
 byte[] exportData;
 WebView browser;String origin;PermissionRequest camera;
 ValueCallback<Uri[]> files;
 protected void onCreate(Bundle b){
  super.onCreate(b);
  origin="https://antlered.invalid";
  open();
 }
 private final java.util.concurrent.ExecutorService io=java.util.concurrent.Executors.newSingleThreadExecutor();
 private class Link {
  @JavascriptInterface public void send(int id,String server,String path,String body){
   io.execute(()->{
    java.net.HttpURLConnection c=null;
    try{
     java.net.URI u=new java.net.URI(server);
     String host=u.getHost();
     if(host==null||u.getUserInfo()!=null||!u.getPath().isEmpty()||u.getQuery()!=null||u.getFragment()!=null)throw new IOException();
     if(!"https".equals(u.getScheme())&&!("http".equals(u.getScheme())&&host.matches("(?:10|127|192\\.168|172\\.(?:1[6-9]|2[0-9]|3[01]))\\.[0-9.]+")&&host.matches("[0-9]+(?:\\.[0-9]+){3}")))throw new IOException();
     if(!path.matches("/(?:api/vaults|sync/(?:pull|push)|account/(?:status|login|logout|setup|pair|issue|devices|revoke|profile))"))throw new IOException();
     c=(java.net.HttpURLConnection)new java.net.URL(server+path).openConnection();
     c.setInstanceFollowRedirects(false);c.setConnectTimeout(7000);c.setReadTimeout(23000);
     c.setRequestProperty("Origin",server);
     c.setRequestProperty("Content-Type","application/json");
     c.setRequestProperty("X-Relay","notes");
     SharedPreferences prefs=getPreferences(0);
     String key="session:"+server;
     if(prefs.contains(key))c.setRequestProperty("Cookie",prefs.getString(key,""));
     if(!body.isEmpty()){
      c.setRequestMethod("POST");c.setDoOutput(true);
      try(OutputStream o=c.getOutputStream()){o.write(body.getBytes("UTF-8"));}
     }
     int status=c.getResponseCode();
     String cookie=c.getHeaderField("Set-Cookie");
     if(cookie!=null&&cookie.matches("(?:__Host-)?relay=.*"))prefs.edit().putString(key,cookie.split(";",2)[0]).commit();
     try(InputStream in=status>=400?c.getErrorStream():c.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
      byte[] buf=new byte[8192];int len;
      if(in!=null)while((len=in.read(buf))!=-1)out.write(buf,0,len);
      respond(id,status,out.toString("UTF-8"));
     }
    }catch(Exception ex){respond(id,0,"");}finally{if(c!=null)c.disconnect();}
   });
  }
  void respond(int id,int status,String text){
   String result="window.replyAndroid?.("+id+","+status+","+org.json.JSONObject.quote(text)+")";
   runOnUiThread(()->{if(browser!=null&&!isFinishing())browser.evaluateJavascript(result,null);});
  }
 }
 protected void onDestroy(){io.shutdownNow();super.onDestroy();}
 boolean trusted(Uri u){return origin.equals(u.getScheme()+"://"+u.getEncodedAuthority());}
 void open(){
  browser=new WebView(this);setContentView(browser);browser.addJavascriptInterface(new Link(),"AndroidLink");
  browser.setOnApplyWindowInsetsListener((v,w)->{v.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());return w;});
  WebSettings s=browser.getSettings();s.setJavaScriptEnabled(true);s.setUserAgentString(s.getUserAgentString()+" RelayAndroid/1");s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  browser.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();if(trusted(u))return false;
    if("https".equals(u.getScheme())&&r.hasGesture())try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}
    return true;
   }
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
    Uri u=req.getUrl();if(!trusted(u)||!"GET".equals(req.getMethod()))return new WebResourceResponse("text/plain","UTF-8",null);
    String path=u.getPath();if(path.equals("/"))path="/index.html";
    if(!path.matches("/[a-zA-Z0-9_-]+\\.(js|css|html|svg|png)"))return new WebResourceResponse("text/plain","UTF-8",null);
    try{WebResourceResponse result=new WebResourceResponse(path.endsWith(".png")?"image/png":path.endsWith(".svg")?"image/svg+xml":path.endsWith(".js")?"text/javascript":path.endsWith(".css")?"text/css":"text/html","UTF-8",getAssets().open(path.substring(1)));result.setResponseHeaders(java.util.Collections.singletonMap("Content-Security-Policy","default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-src 'none'; object-src 'none'"));return result;}catch(Exception e){return new WebResourceResponse("text/plain","UTF-8",null);}
   }
  });
  browser.setWebChromeClient(new WebChromeClient(){
   public boolean onJsPrompt(WebView view,String source,String message,String value,JsPromptResult result){
    if(!trusted(Uri.parse(source))||!message.startsWith("RelaySave:")||value==null||value.length()>32000000){result.cancel();return true;}
    try{
     exportData=android.util.Base64.decode(value,android.util.Base64.DEFAULT);
     Intent out=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/octet-stream").addCategory(Intent.CATEGORY_OPENABLE);
     out.putExtra(Intent.EXTRA_TITLE,Uri.decode(message.substring(10)).replace('/','_'));
     startActivityForResult(out,4);result.confirm("ok");
    }catch(Exception e){exportData=null;result.cancel();}
    return true;
   }
   public void onPermissionRequest(PermissionRequest r){
    if(!trusted(r.getOrigin())||!java.util.Arrays.asList(r.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE)){r.deny();return;}
    camera=r;if(checkSelfPermission("android.permission.CAMERA")==0)allowCamera(true);else requestPermissions(new String[]{"android.permission.CAMERA"},1);
   }
   public void onPermissionRequestCanceled(PermissionRequest r){if(camera==r)camera=null;}
   public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams params){
    if(files!=null)files.onReceiveValue(null);files=cb;
    Intent intent=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
    startActivityForResult(intent,3);return true;
   }
  });
  browser.loadUrl(origin+"/?launch=1");
 }
 void allowCamera(boolean ok){if(camera==null)return;if(ok)camera.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE});else camera.deny();camera=null;}
 public void onRequestPermissionsResult(int i,String[] p,int[] g){allowCamera(g.length>0&&g[0]==0);}
 protected void onActivityResult(int req,int result,Intent data){
  if(req==4&&exportData!=null){
   if(result==RESULT_OK&&data!=null){
    try(OutputStream out=getContentResolver().openOutputStream(data.getData())){out.write(exportData);}
    catch(Exception e){Toast.makeText(this,"Could not save file",Toast.LENGTH_LONG).show();}
   }
   exportData=null;
  }
  if(req==3&&files!=null){
   if(result==RESULT_OK&&data!=null&&data.getClipData()!=null){
    ClipData c=data.getClipData();Uri[] uris=new Uri[c.getItemCount()];for(int i=0;i<uris.length;i++)uris[i]=c.getItemAt(i).getUri();files.onReceiveValue(uris);
   }else files.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data));
   files=null;
  }
 }
 protected void onPause(){super.onPause();CookieManager.getInstance().flush();}
 public void onBackPressed(){
  if(browser==null){finish();return;}
  browser.evaluateJavascript("Boolean(window.antleredBack && window.antleredBack())",value->{if(!"true".equals(value))showExitMenu();});
 }
 void showExitMenu(){
  new AlertDialog.Builder(this).setTitle("Antlered Task").setItems(new String[]{"Return to Antlered Task","Close"},(d,i)->{if(i==1)finish();}).show();
 }
}
