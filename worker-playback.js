// Timeline only. No network, models, accounts, or operating-system access.
export function createPlayback({ durations, onFrame, onState = () => {}, now = () => performance.now(), schedule = setTimeout, cancel = clearTimeout }) {
  let step=0, elapsed=0, startedAt=0, timer=null, running=false;
  let visible=false, hidden=false, paused=false, reduced=false, explicit=false;
  const status=()=>({step, elapsed:running?elapsed+now()-startedAt:elapsed, running, paused, visible, hidden, reduced});
  function freeze(){
    if(running)elapsed=Math.min(durations[step],elapsed+now()-startedAt);
    running=false;if(timer!==null)cancel(timer);timer=null;
  }
  function sync(){
    freeze();
    if(visible&&!hidden&&!paused&&(!reduced||explicit)){
      running=true;startedAt=now();
      timer=schedule(()=>{timer=null;running=false;elapsed=0;step=(step+1)%durations.length;onFrame(step,step===0);sync();},Math.max(0,durations[step]-elapsed));
    }
    onState(status());
  }
  return {
    get:status,
    visibility(value){visible=value;sync();},
    hidden(value){hidden=value;sync();},
    reduced(value){reduced=value;if(value)explicit=false;sync();},
    pause(){paused=true;sync();},
    play(){paused=false;explicit=true;sync();},
    seek(value,{play=false}={}){freeze();step=Math.max(0,Math.min(durations.length-1,value));elapsed=0;paused=!play;if(play)explicit=true;onFrame(step,false);sync();},
    reset({play=false}={}){freeze();step=0;elapsed=0;paused=!play;explicit=play;onFrame(step,true);sync();},
    destroy(){freeze();}
  };
}
