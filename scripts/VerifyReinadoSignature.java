import java.io.*;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.jar.*;
public class VerifyReinadoSignature {
  static String fingerprint(JarFile jar,JarEntry entry) throws Exception {
    try(InputStream in=jar.getInputStream(entry)){in.transferTo(OutputStream.nullOutputStream());}
    var cert=entry.getCertificates();
    if(cert==null||cert.length==0)throw new Exception("Unsigned entry "+entry.getName());
    return HexFormat.of().withUpperCase().formatHex(MessageDigest.getInstance("SHA-256").digest(cert[0].getEncoded()));
  }
  public static void main(String[] args)throws Exception{
    String current=null,previous=null;int count=0;
    try(JarFile jar=new JarFile(args[0],true)){
      Set<String> names=new HashSet<>();
      for(var entries=jar.entries();entries.hasMoreElements();){
        JarEntry e=entries.nextElement();
        if(!names.add(e.getName()))throw new Exception("Duplicate "+e.getName());
        if(e.isDirectory()||e.getName().startsWith("META-INF/"))continue;
        String mark=fingerprint(jar,e);
        if(current!=null&&!current.equals(mark))throw new Exception("Mixed signers");
        current=mark;count++;
      }
    }
    try(JarFile jar=new JarFile(args[1],true)){
      for(var entries=jar.entries();entries.hasMoreElements();){
        JarEntry e=entries.nextElement();
        if(!e.isDirectory()&&!e.getName().startsWith("META-INF/")){previous=fingerprint(jar,e);break;}
      }
    }
    if(current==null||!current.equals(previous))throw new Exception("Certificate differs from previous release");
    System.out.println("PASS "+count+" signed content entries; same certificate as code31");
    System.out.println("Certificate SHA-256 "+current);
  }
}
