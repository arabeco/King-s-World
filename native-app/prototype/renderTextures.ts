export type Texture = { source: CanvasImageSource; width:number; height:number };
type Entry = {
  url:string; pinned:boolean; seen:number; active:boolean; storage?:Texture; failed?:boolean;
  load?:Promise<void>; release?:()=>void;
};

export class TexturePool {
  private entries = new Map<string,Entry>();
  private inFlight = 0;
  private wake: ReturnType<typeof setTimeout> | undefined;
  private wakeAt=Infinity;
  private revision = 0;
  private peak = 0;
  onReady?:()=>void;

  constructor(private readonly budget: number) {}

  async preload(urls: string[]) {
    for(let i=0;i<urls.length;i+=3) {
      await Promise.all(urls.slice(i,i+3).map(url=>{
        const entry=this.touch(url,true);
        return entry.load;
      }));
    }
  }

  get(url: string) { return this.touch(url,false).storage; }
  peek(url: string) { return this.entries.get(url)?.storage; }
  begin() {
    for(const entry of this.entries.values()) if(!entry.pinned) entry.active=false;
  }

  private touch(url: string,pinned: boolean) {
    let entry=this.entries.get(url);
    if(!entry) {
      entry={url,pinned,seen:performance.now(),active:true};
      this.entries.set(url,entry);
    }
    entry.active=true;
    entry.seen=performance.now();
    if(!entry.load&&!entry.failed&&this.inFlight<3) this.decode(entry);
    return entry;
  }

  private decode(entry: Entry) {
    this.inFlight++;
    entry.load=(async()=>{
      const image=new Image();
      image.src=entry.url;
      await image.decode();
      if(typeof createImageBitmap==="function") {
        const bitmap=await createImageBitmap(image).catch(()=>null);
        if(bitmap) {
          entry.storage={source:bitmap,width:bitmap.width,height:bitmap.height};
          entry.release=()=>bitmap.close();
          image.removeAttribute("src");
        }
      }
      if(!entry.storage) {
        entry.storage={source:image,width:image.naturalWidth,height:image.naturalHeight};
        entry.release=()=>image.removeAttribute("src");
      }
      this.revision++;
      this.peak=Math.max(this.peak,this.bytes());
    })().catch(()=>{entry.failed=true;}).finally(()=>{
      this.inFlight--;
      this.onReady?.();
    });
  }

  private bytes() {
    let bytes=0;
    for(const entry of this.entries.values()) if(entry.storage) bytes+=entry.storage.width*entry.storage.height*4;
    return bytes;
  }

  end() {
    const idle=[...this.entries.values()].filter(entry=>!entry.active&&!entry.pinned)
      .sort((a,b)=>a.seen-b.seen);
    let size=this.bytes();
    const now=performance.now();
    for(const entry of idle) {
      const disposed=entry.storage||entry.failed||!entry.load;
      if(!disposed || (entry.storage&&size<=this.budget&&now-entry.seen<10000)) continue;
      if(entry.storage) size-=entry.storage.width*entry.storage.height*4;
      entry.release?.();
      this.entries.delete(entry.url);
    }
    let deadline=Infinity;
    for(const entry of idle) if(entry.storage&&this.entries.has(entry.url)) deadline=Math.min(deadline,entry.seen+10000);
    if(deadline!==this.wakeAt) {
      if(this.wake) clearTimeout(this.wake);
      this.wakeAt=deadline;
      this.wake=Number.isFinite(deadline) ? setTimeout(()=>{
        this.wake=undefined;this.wakeAt=Infinity;this.end();
      },Math.max(1,deadline-now+15)) : undefined;
    }
  }

  stats() {
    return {decoded:[...this.entries.values()].filter(entry=>entry.storage).length,
      bytes:this.bytes(),peak:this.peak,revision:this.revision,inFlight:this.inFlight};
  }
}


export type RenderSurface = {source:CanvasImageSource;width:number;height:number;dispose:()=>void};

export function freezeSurface(canvas:HTMLCanvasElement):RenderSurface {
  let disposed=false;
  const freeCanvas=()=>{canvas.width=canvas.height=0;};
  const surface:RenderSurface={
    source:canvas,width:canvas.width,height:canvas.height,
    dispose:()=>{disposed=true;freeCanvas();},
  };
  if(typeof createImageBitmap==="function") {
    void createImageBitmap(canvas).then(bitmap=>{
      if(disposed) {bitmap.close();return;}
      freeCanvas();
      surface.source=bitmap;
      surface.dispose=()=>{disposed=true;bitmap.close();};
    }).catch(()=>{});
  }
  return surface;
}
