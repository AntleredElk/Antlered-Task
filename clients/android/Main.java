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
  origin=getPreferences(0).getString("server","");
  if(origin.isEmpty())setup();else open();
 }
 void setup(){
  final EditText field=new EditText(this);field.setHint("https://tasks.example.com");field.setSingleLine(true);
  new AlertDialog.Builder(this).setTitle("Your Antlered Task server").setView(field).setMessage("Enter your own trusted HTTPS server address.").setPositiveButton("Connect",(d,i)->{
   String url=field.getText().toString().trim().replaceFirst("/$","");
   if(!url.matches("https://[a-zA-Z0-9.-]+(:[0-9]{1,5})?")){Toast.makeText(this,"Use https:// followed by the server name",Toast.LENGTH_LONG).show();setup();return;}
   origin=url;getPreferences(0).edit().putString("server",url).apply();open();
  }).setOnCancelListener(d->finish()).show();
 }
 boolean trusted(Uri u){return origin.equals(u.getScheme()+"://"+u.getEncodedAuthority());}
 void open(){
  browser=new WebView(this);setContentView(browser);
  browser.setOnApplyWindowInsetsListener((v,w)->{v.setPadding(w.getSystemWindowInsetLeft(),w.getSystemWindowInsetTop(),w.getSystemWindowInsetRight(),w.getSystemWindowInsetBottom());return w;});
  WebSettings s=browser.getSettings();s.setJavaScriptEnabled(true);s.setUserAgentString(s.getUserAgentString()+" RelayAndroid/1");s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  browser.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();if(trusted(u))return false;
    if("https".equals(u.getScheme())&&r.hasGesture())try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception ignored){}
    return true;
   }
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest req){
    Uri u=req.getUrl();if(!trusted(u)||!"GET".equals(req.getMethod()))return null;
    String path=u.getPath();if(path.equals("/"))path="/index.html";
    if(!path.matches("/[a-zA-Z0-9_-]+\\.(js|css|html|svg|png)"))return null;
    try{return new WebResourceResponse(path.endsWith(".png")?"image/png":path.endsWith(".svg")?"image/svg+xml":path.endsWith(".js")?"text/javascript":path.endsWith(".css")?"text/css":"text/html","UTF-8",getAssets().open(path.substring(1)));}catch(Exception e){return null;}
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
  browser.loadUrl(origin+"/");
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
  new AlertDialog.Builder(this).setTitle("Antlered Task").setItems(new String[]{"Return to Antlered Task","Change server","Close"},(d,i)->{if(i==1){getPreferences(0).edit().clear().commit();finish();}if(i==2)finish();}).show();
 }
}
