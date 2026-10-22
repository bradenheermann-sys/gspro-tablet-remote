$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Diagnostics;
using System.Runtime.InteropServices;
public static class GolfKeyboard {
 [StructLayout(LayoutKind.Sequential)] struct INPUT { public uint type; public UNION u; }
 [StructLayout(LayoutKind.Explicit)] struct UNION { [FieldOffset(0)] public KEYBDINPUT ki; [FieldOffset(0)] public MOUSEINPUT mi; }
 [StructLayout(LayoutKind.Sequential)] struct KEYBDINPUT { public ushort vk, scan; public uint flags, time; public UIntPtr extra; }
 [StructLayout(LayoutKind.Sequential)] struct MOUSEINPUT { public int x,y; public uint data,flags,time; public UIntPtr extra; }
 [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
 [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
 [DllImport("user32.dll", SetLastError=true)] static extern uint SendInput(uint count, INPUT[] inputs, int size);
 public static void Send(int[] keys) {
   uint pid; GetWindowThreadProcessId(GetForegroundWindow(),out pid);
   var name=Process.GetProcessById((int)pid).ProcessName;
   if (!name.Equals("GSPro",StringComparison.OrdinalIgnoreCase)) throw new Exception("Bring GSPro to the foreground on your PC, then try again.");
   try { foreach(int key in keys) Stroke(key,false); System.Threading.Thread.Sleep(45); }
   finally { for(int i=keys.Length-1;i>=0;i--) Stroke(keys[i],true); }
 }
 static void Stroke(int key,bool up) {
   var input=new INPUT(); input.type=1; input.u.ki.vk=(ushort)key;
   input.u.ki.flags=(up?2u:0u) | ((key>=37 && key<=40)?1u:0u);
   if(SendInput(1,new INPUT[]{input},Marshal.SizeOf(typeof(INPUT)))!=1) throw new Exception("Windows blocked keyboard input. Run the controller at the same privilege level as GSPro.");
 }
}
'@
while ($null -ne ($line = [Console]::ReadLine())) {
 try { $keys = [int[]](ConvertFrom-Json $line); [GolfKeyboard]::Send($keys); [Console]::WriteLine('OK') }
 catch { [Console]::WriteLine($_.Exception.GetBaseException().Message) }
}
