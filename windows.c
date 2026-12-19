#include <windows.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int main(void){
 char path[2048],url[512]={0},args[1024],edge[2048];
 snprintf(path,sizeof(path),"%s\\Relay-server.txt",getenv("LOCALAPPDATA"));
 FILE *f=fopen(path,"r");if(f){fgets(url,sizeof(url),f);fclose(f);}
 if(!url[0]||(GetAsyncKeyState(VK_SHIFT)&0x8000)){
  printf("Antlered Task Beta 3 - enter your HTTPS server address (no path): ");fflush(stdout);
  if(!fgets(url,sizeof(url),stdin))return 1;
 }
 url[strcspn(url,"\r\n")]=0;
 if(strlen(url)>8&&url[strlen(url)-1]=='/')url[strlen(url)-1]=0;
 if(strncmp(url,"https://",8)||!url[8]||strspn(url+8,"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.-:")!=strlen(url+8)){
  MessageBoxA(NULL,"Use https://your-server-hostname","Antlered Task",MB_OK);return 1;
 }
 f=fopen(path,"w");if(f){fputs(url,f);fclose(f);}
 snprintf(args,sizeof(args),"--app=%s",url);
 char *roots[]={"ProgramFiles(x86)","ProgramFiles","LOCALAPPDATA"};
 for(int i=0;i<3;i++){if(!getenv(roots[i]))continue;
 snprintf(edge,sizeof(edge),"%s\\Microsoft\\Edge\\Application\\msedge.exe",getenv(roots[i]));
 if(GetFileAttributesA(edge)!=INVALID_FILE_ATTRIBUTES&&(INT_PTR)ShellExecuteA(NULL,"open",edge,args,NULL,SW_SHOW)>32)return 0;}
 return (INT_PTR)ShellExecuteA(NULL,"open",url,NULL,NULL,SW_SHOW)>32?0:1;
}
