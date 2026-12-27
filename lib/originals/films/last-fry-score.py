"""Salt Circuit: original 150 BPM electronic score and stereo fight effects.
Reads a JSON array of [seconds, effect, gain, duration?, pan?] from stdin.
Prints a stereo WAV file to stdout. Requires numpy and soundfile.
"""
import io,json,sys
import numpy as np
import soundfile as sf

sr=44100
rng=np.random.default_rng(2519)
TAU=np.pi*2
def clock(length):return np.arange(round(length*sr))/sr
def fade(t,end,s=.008):return np.minimum(1,t/s)*np.clip((end-t)/s,0,1)
def note(n):return 440*2**((n-69)/12)
def noise(t):return rng.normal(0,1,len(t))
def hit(t,base=58):
    return np.sin(TAU*(base*t+3.8*(1-np.exp(-48*t))))*np.exp(-13*t)+noise(t)*.12*np.exp(-130*t)
def write(out,x,t0,gain,pan=0):
    j=round(max(0,t0)*sr);n=min(len(x),len(out)-j)
    if n<=0:return
    out[j:j+n,0]+=x[:n]*gain*(1-pan)**.5
    out[j:j+n,1]+=x[:n]*gain*(1+pan)**.5
def voice(t,f):return np.sin(TAU*f*t)
def push(t):return np.tanh(2.6*t)
def score(events):
    out=np.zeros((120*sr,2),dtype='float32')
    motif=[0,7,12,15,14,7,10,3,0,10,7,15,19,14,12,7]
    for bar in range(75):
        a=bar*1.6; root=[38,34,41,36,38,43,34,33][bar%8];f=note(root)
        if a>97 or 49<a<56 or 64<a<70:continue
        rush=11<=a<=21 or 28<=a<48 or 58<=a<64 or a>=82
        drum=.75 if rush else .16 if a<9 else .36
        t=clock(1.75);env=fade(t,1.75,.18)
        for k,v in enumerate([0,7,14]):
            hz=note(root+12+v);p=voice(t,hz)+voice(t,hz*.994)*.5
            write(out,p*env,a,.046,[-.57,.62,.18][k])
        for i in range(16):
            st=a+i*.1
            if i in ([0,3,6,8,10,14] if rush else [0,8]):
                t=clock(.34);write(out,hit(t)*fade(t,.34,.001),st,.54*drum)
                hz=f*(2 if i in [6,10] else 1);t=clock(.21)
                b=push(voice(t,hz)+.43*voice(t,2*hz)+.17*voice(t,3*hz))
                write(out,b*fade(t,.21,.023),st,.21 if rush else .108)
            if i in [4,12]:
                t=clock(.19);s=(.58*voice(t,186)+.45*noise(t))*np.exp(-21*t)*fade(t,.19,.001)
                write(out,s,st,drum*.35);write(out,s,st+.035,drum*.16,.57)
            if i%2==0 or rush:
                t=clock(.055);h=np.diff(noise(t),prepend=0)*np.exp(-96*t)
                write(out,h,st,.039*drum,(-.63 if i%3 else .58))
            if a<9 or 71<a<82 or rush:
                if i%2 and (not rush or bar%3):continue
                hz=note(root+24+motif[(i+bar%4*3)%16]);t=clock(.28)
                s=push(voice(t,hz)+.36*voice(t,hz*2)+.35*voice(t,hz*1.005))*np.exp(-14*t)*fade(t,.28)
                write(out,s,st,.092,(-.3 if i%3 else .3));write(out,s,st+.29,.04,.65)
    # The big clash draws energy from one stereo side, then the other.
    for k,start in enumerate([70.88,77.6]):
        t=clock(96.8-start);x=t/t[-1];s=np.sin(TAU*(55*t+.95*t*t)+np.sin(113*t)*(x*5+.5))
        write(out,(s+.32*noise(t))*x*fade(t,t[-1],.4),start,.11,(-.65 if k==0 else .65))
    for tm,name,g,*opts in events:
        dur=opts[0] if opts else 1.4;pan=opts[1] if len(opts)>1 else 0
        if name.startswith('wind'):
            t=clock(dur);s=np.convolve(noise(t),np.ones(120)/35,'same')*.18*(.75+.25*np.sin(3*t))
        elif 'impact' in name or name=='sub_drop':
            big=name in ('impact_boom','impact_crash','sub_drop');t=clock(2.4 if big else .49)
            s=hit(t,rng.uniform(44,55) if big else rng.uniform(79,130))+.37*noise(t)*np.exp(-t*(4 if big else 26))
            s+=.63*np.sin(TAU*(39*t+4.6*(1-np.exp(-22*t))))*np.exp(-t*(2.3 if big else 15))
            if name=='impact_metal_clang':s+=.27*voice(t,939)*np.exp(-11*t)+.15*voice(t,1553)*np.exp(-13*t)
            write(out,s,tm+.128,g*.15,-pan)
        elif 'whoosh' in name or 'riser' in name or name=='reverse_swell':
            t=clock(.35 if name=='whoosh_fast' else dur);x=t/t[-1];rise='whoosh' not in name
            curve=x**2 if rise else np.sin(np.pi*x)**3
            s=curve*(.37*np.convolve(noise(t),np.ones(18)/6,'same')+.31*np.sin(TAU*(95*t+(85 if rise else -34)*t*x)))
        elif 'honk' in name:
            t=clock(.55);s=push(np.sin(TAU*(422*t-163*t*t))+.55*np.sin(TAU*(858*t-321*t*t)))*np.sin(np.pi*t/.55)**.6
        elif 'thunder' in name:
            t=clock(dur);s=np.convolve(noise(t),np.ones(446)/20,'same')*.42*np.exp(-1.04*t)
        elif name=='music_suspense_stab':
            t=clock(1.6);s=push(voice(t,73)+voice(t,114)+voice(t,149))*np.exp(-2*t)
        elif name in ('carton_thump','paper_rustle','sparkler_fizzle'):
            t=clock(dur);s=noise(t)*.17*np.exp(-t*(.5 if name=='sparkler_fizzle' else 10))
        else:
            t=clock(dur);s=sum(np.sin(TAU*f*t)*np.exp(-6*t) for f in (1066,1599,2680))*.26
        write(out,s*fade(t,t[-1],.003),tm,.55*g,pan)
    return push(out*.8)*.67
if __name__=='__main__':
    buf=io.BytesIO();sf.write(buf,score(json.load(sys.stdin)),sr,format='WAV');sys.stdout.buffer.write(buf.getvalue())
