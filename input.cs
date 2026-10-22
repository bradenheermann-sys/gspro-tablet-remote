using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Threading;

public static class GolfInput {
 [StructLayout(LayoutKind.Sequential)] struct INPUT { public uint type; public UNION u; }
 [StructLayout(LayoutKind.Explicit)] struct UNION { [FieldOffset(0)] public KEYBDINPUT ki; [FieldOffset(0)] public MOUSEINPUT mi; }
 [StructLayout(LayoutKind.Sequential)] struct KEYBDINPUT { public ushort vk, scan; public uint flags, time; public UIntPtr extra; }
 [StructLayout(LayoutKind.Sequential)] struct MOUSEINPUT { public int x,y; public uint data,flags,time; public UIntPtr extra; }
 [StructLayout(LayoutKind.Sequential)] struct POINT { public int x,y; }
 [StructLayout(LayoutKind.Sequential)] struct RECT { public int left,top,right,bottom; }
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
 [DllImport("user32.dll")] static extern bool GetClientRect(IntPtr h, out RECT rect);
 [DllImport("user32.dll")] static extern bool ClientToScreen(IntPtr h, ref POINT point);
 [DllImport("user32.dll")] static extern bool GetCursorPos(out POINT point);
 [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
 [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(POINT point);
 [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint flag);
 [DllImport("user32.dll", SetLastError=true)] static extern uint SendInput(uint count, INPUT[] inputs, int size);
 static readonly object gate = new object();
 static int[] heldKeys = new int[0];
 static bool heldMouse;
 static string holdId;
 static IntPtr holdWindow;
 static long expires;
 static readonly Stopwatch clock = Stopwatch.StartNew();
 static readonly Timer watchdog = new Timer(delegate { lock(gate) {
   if(holdId != null && (clock.ElapsedMilliseconds >= expires || GetForegroundWindow() != holdWindow)) ReleaseInternal();
 } }, null, 50, 50);

 public static string Status() {
   IntPtr h = GetForegroundWindow();
   if(IsGolf(h)) return "ready";
   var processes = Process.GetProcessesByName("GSPro");
   bool running = processes.Length > 0;
   foreach(var p in processes) p.Dispose();
   return running ? "not-active" : "not-running";
 }
 static bool IsGolf(IntPtr h) {
   try { uint pid; GetWindowThreadProcessId(h,out pid); using(var p=Process.GetProcessById((int)pid)) return p.ProcessName.Equals("GSPro",StringComparison.OrdinalIgnoreCase); }
   catch { return false; }
 }
 static IntPtr Guard() {
   var h=GetForegroundWindow();
   if(!IsGolf(h)) { ReleaseInternal(); throw new Exception("Bring GSPro to the foreground on your PC, then try again."); }
   return h;
 }
 static void Emit(INPUT input) {
   if(SendInput(1,new INPUT[]{input},Marshal.SizeOf(typeof(INPUT)))!=1)
     throw new Exception("Windows blocked input. Run the controller at the same privilege level as GSPro.");
 }
 static void Key(int key,bool up) {
   var input=new INPUT(); input.type=1; input.u.ki.vk=(ushort)key;
   input.u.ki.flags=(up?2u:0u) | ((key>=37 && key<=40)?1u:0u); Emit(input);
 }
 static void Mouse(uint flags,int data) { var input=new INPUT(); input.u.mi.flags=flags; input.u.mi.data=unchecked((uint)data); Emit(input); }
 static void ReleaseInternal() {
   var keys=heldKeys; bool mouse=heldMouse;
   heldKeys=new int[0]; heldMouse=false; holdId=null;
   for(int i=keys.Length-1;i>=0;i--) { try { Key(keys[i],true); } catch {} }
   if(mouse) { try { Mouse(4,0); } catch {} }
 }
 public static void Release(string id) { lock(gate) { if(id==null || id==holdId) ReleaseInternal(); } }
 public static void Tap(int[] keys) { lock(gate) {
   Guard(); ReleaseInternal();
   try { foreach(int key in keys) { Guard(); Key(key,false); } Thread.Sleep(40); }
   finally { for(int i=keys.Length-1;i>=0;i--) { try { Key(keys[i],true); } catch {} } }
 } }
 public static void Hold(string id,int[] keys,bool mouse) { lock(gate) {
   var h=Guard(); ReleaseInternal();
   if(mouse) CheckPointer(h);
   holdId=id; holdWindow=h; heldKeys=keys; heldMouse=mouse; expires=clock.ElapsedMilliseconds+650;
   try { if(mouse) Mouse(2,0); else foreach(int key in keys) Key(key,false); }
   catch { ReleaseInternal(); throw; }
 } }
 public static void Renew(string id) { lock(gate) {
   Guard();
   if(holdId!=id || clock.ElapsedMilliseconds>=expires) { ReleaseInternal(); throw new Exception("Hold expired. Release and press again."); }
   expires=clock.ElapsedMilliseconds+650;
 } }
 static void CheckPointer(IntPtr h) {
   POINT p; GetCursorPos(out p);
   if(GetAncestor(WindowFromPoint(p),2)!=h) throw new Exception("Move the pointer onto GSPro with the trackpad before clicking.");
 }
 public static void Pointer(string kind,int dx,int dy,int delta) { lock(gate) {
   var h=Guard();
   if(kind=="move") {
     RECT r; POINT origin=new POINT(); POINT p;
     if(!GetClientRect(h,out r)||!ClientToScreen(h,ref origin)||!GetCursorPos(out p)||r.right<2||r.bottom<2) throw new Exception("GSPro window is unavailable.");
     int x=Math.Max(origin.x,Math.Min(origin.x+r.right-1,p.x+dx));
     int y=Math.Max(origin.y,Math.Min(origin.y+r.bottom-1,p.y+dy));
     if(!SetCursorPos(x,y)) throw new Exception("Windows blocked pointer movement.");
   } else {
     CheckPointer(h);
     if(kind=="click"||kind=="right") {
       uint down=kind=="click"?2u:8u, up=kind=="click"?4u:16u;
       try { Mouse(down,0); } finally { Mouse(up,0); }
     } else if(kind=="scroll") Mouse(0x800,delta);
     else throw new Exception("Unknown pointer command.");
   }
 } }
 public static void Text(string text) { lock(gate) {
   Guard(); ReleaseInternal();
   foreach(char ch in text) {
     Guard(); var input=new INPUT(); input.type=1; input.u.ki.scan=ch; input.u.ki.flags=4;
     try { Emit(input); } finally { input.u.ki.flags=6; Emit(input); }
   }
 } }
}
