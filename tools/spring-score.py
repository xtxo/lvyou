#!/usr/bin/env python3
"""窗纸透着光 · original miniature for LVYOU.APP / 2000 年春节.

Render: Python 3 + numpy + scipy + ffmpeg (libmp3lame). No soundfonts,
recordings, samples or network. Run in the desired output directory.
Twelve bars of 4/4; 1152 MPEG-2 layer III frames before encoder delay.
"""
import subprocess
from pathlib import Path
import numpy as np
from scipy import signal

rng = np.random.default_rng(20000204)
rate = 24000
beat = .576
N = round(48 * beat * rate)
tau = 2*np.pi
clock = np.arange(N)/rate
mix = np.zeros(N)
wet = np.zeros(N)

def span(s):
    return np.arange(round(s*rate))/rate

def filter_(x, band, mode='bandpass', order=2):
    return signal.sosfilt(signal.butter(order,band,mode,fs=rate,output='sos'), x)

def air(t, lo, hi):
    n = filter_(rng.normal(size=len(t)), (lo,hi))
    return n/(np.std(n)+1e-9)

def grain(t, speed=25):
    grid = np.linspace(0,t[-1], max(3,round(speed*t[-1])+2))
    return np.interp(t, grid, rng.normal(size=len(grid)))

def pulse(t, a, end, r):
    return (1-np.exp(-t/a)) * np.exp(-np.maximum(t-end,0)/r)

def put(b, note, level, send=.5, shift=.007):
    # Near-imperceptible rubato at the ends of each four-bar phrase.
    when = b*beat + .024*np.sin(tau*b/16)**3 + .006*np.sin(tau*b/4)
    offset = round((when + shift*rng.normal())*rate)
    idx = (np.arange(len(note)) + offset) % N
    mix[idx] += note*level
    wet[idx] += note*level*send

def hz(p):
    # MIDI pitch, with small uncorrelated tuning differences.
    return 440*2**((p-69+rng.normal()*.028)/12)

def pipe(b,p,d,level=1,slide=0,flourish=False):
    # Air column, breath at the embouchure, and the bright vibrating membrane.
    dur = d*beat
    t = span(dur+.17)
    v = np.sin(tau*rng.uniform(4.6,5.8)*t + rng.uniform(0,tau))
    lift = np.clip((t-.07)/.25,0,1)
    drift = -.22*np.exp(-t/.022) + .024*grain(t,17) + .115*v*lift
    drift -= slide*np.exp(-(t/.056)**2)
    drift -= .28*np.clip((t-dur+.01)/.092,0,1)
    if flourish:
        drift += 1.85*np.exp(-((t-.078)/.018)**4)
    ph = tau/rate*np.cumsum(hz(p)*2**(drift/12))
    body = pulse(t,.014,dur-.013,.022)
    amp = (1-.10*t/(dur+.08) + (.028+.032*lift)*v + .016*grain(t)) * body
    x = np.sin(ph) + .26*np.sin(2*ph+.13) + .19*np.sin(3*ph-.46)
    x += (.080 + .14*np.exp(-t/.082))*(np.sin(4*ph)+.52*np.sin(5*ph))
    x += .087*np.sin(6*ph+.75)*(.9+.25*grain(t,60))
    x += .044*np.sin(7*ph+.65*np.sin(ph))*(1+.55*grain(t,70))
    x += air(t,1600,5700)*(.035+.102*np.exp(-t/.041))
    put(b,x*amp,.213*level,.80,.004)

def bow(b,p,d,level=1,slide=0):
    # Bowed reply with swelling attack, a soft portamento and friction noise.
    dur = d*beat
    t = span(dur+.33)
    v = np.sin(tau*t*rng.uniform(5.4,6.4)+.28*grain(t,6))
    lean = .275*v*np.clip(t/.19,0,1) + .021*grain(t)
    lean -= slide*np.exp(-(t/.070)**2)
    ph = tau/rate*np.cumsum(hz(p)*2**(lean/12))
    x = np.zeros_like(t)
    for k,a in enumerate([1,.49,.41,.26,.22,.18,.128,.117,.091,.072,.056,.048,.034,.028,.019],1):
        x += a*np.sin(k*ph+1.5*np.sin(k)+.012*k*grain(t,40))
    x += .079*air(t,920,5200)
    x += .14*air(t,720,5800)*np.exp(-t/.039)
    env = pulse(t,.027,dur-.031,.048)*(.94+.055*v+.022*grain(t))
    env *= .85+.3*np.sin(np.pi*np.minimum(1,t/dur))
    put(b,env*x,level*.148,.86)

def strings(b,p,d,level):
    # A small, soft string section, one part per chord tone.
    dur=d*beat
    t=span(dur+.62)
    chord=np.zeros_like(t)
    for i in range(4):
        v=np.sin(tau*rng.uniform(4.2,5.7)*t+rng.uniform(0,tau))
        f=hz(p)*2**(((i-1.5)*.054+.087*v+.032*grain(t,12))/12)
        phi=tau/rate*np.cumsum(f)
        for k,a in enumerate([1,.54,.32,.21,.12,.08,.054,.043],1):
            chord += a*np.sin(phi*k + rng.uniform(0,tau))
    env=pulse(t,.106,dur-.052,.103)*(.85+.1*grain(t,3))
    put(b-.075,env*chord,level*.029,.85)

def hammer(b,p,level,ring=1):
    # Yangqin: two nearly unison courses, a timber attack and stiff wire modes.
    t=span(1.9*ring)
    f=hz(p)
    x=np.zeros_like(t)
    for detune in [.9983,1.0017]:
        for k,a in enumerate([1,.54,.48,.25,.2,.08,.13,.08,.051,.042],1):
            h=f*k*detune*np.sqrt(1+.00031*k*k)
            if h>9600: break
            x += a*np.exp(-(2.75+.98*k)*t/ring)*np.sin(tau*h*t+.12*k)
    x += .35*np.exp(-t/.008)*air(t,1020,6150)
    put(b,x*(1-np.exp(-t/.0018)),level*.089,.55)

def pluck(b,p,level):
    # Round-bodied, somewhat dry lute.
    t=span(.78)
    f=hz(p)
    phi=tau*f*(t+.00031*(1-np.exp(-t/.037)))
    x=sum(np.sin(k*phi)*np.sin(.79*k)*np.exp(-t*(5.7+k*.81))/k**.62 for k in range(1,12))
    x+=.22*air(t,780,3950)*np.exp(-t/.011)
    put(b,x*(1-np.exp(-t/.002)),level*.108,.45)

def bass(b,p,level):
    t=span(1.52)
    phi=tau*hz(p)*(t+.00061*(1-np.exp(-t/.036)))
    x=sum(np.sin(k*phi+.52*k)*a*np.exp(-t*(1.97+.77*k)) for k,a in enumerate([1,.77,.54,.3,.13,.09],1))
    x+=.09*air(t,180,1750)*np.exp(-t/.024)
    put(b,x*pulse(t,.009,.46,.12),level*.147,.32)

def drum(b,gain):
    t=span(.68)
    phi=tau*(119*t+1.1*(1-np.exp(-t/.022)))
    x=np.sin(phi)*np.exp(-t/.093)+.33*np.sin(phi*1.57)*np.exp(-t/.064)
    x+=.55*air(t,280,2700)*np.exp(-t/.011)
    put(b,x*(1-np.exp(-t/.0013)),gain*.175,.39)

def block(b,gain):
    t=span(.19)
    f=rng.uniform(740,800)
    x=sum(np.sin(tau*f*k*t)*a*np.exp(-t/r) for k,a,r in [(1,1,.016),(1.52,.54,.009),(2.74,.31,.007)])
    x+=air(t,1600,5100)*np.exp(-t/.0037)
    put(b,x*(1-np.exp(-t/.0008)),gain*.102,.48)

def gong(b,gain,small=False):
    t=span(1.34 if small else 2.71)
    f=492 if small else 210
    dz=(.15 if small else -.077)*.28
    phi=tau*f*(t-dz*(1-np.exp(-t/.28)))
    x=np.zeros_like(t)
    for k,a in [(1,.65),(1.07,.3),(1.53,.56),(2.14,.32),(2.96,.28),(3.61,.21),(4.44,.08),(6.85,.065)]:
        x+=a*np.sin(k*phi+.11*np.sin(5*phi))*np.exp(-t*(1.6+.66*k)*(2 if small else 1))
    x+=.29*air(t,1850,6930)*np.exp(-t/.118)
    put(b,x*(1-np.exp(-t/.004)),gain*.155,.91)

def airbrush(b,gain):
    t=span(.3)
    put(b,air(t,4100,7830)*pulse(t,.003,.009,.038),gain*.024,.53)

# D pentatonic. A short remembered refrain, played by the flute; the reply
# drops into the fiddle's lower octave and ends with both playing together.
tune = [
[(0,78,.69,.96,.42,1),(.75,76,.21), (1,74,.40), (1.5,76,.36,.76),
 (2,78,.69), (2.75,81,.2,.89),(3,78,.39), (3.5,76,.36,.75)],
[(0,74,1.39,.96,.5),(1.5,71,.41,.75), (2,69,.68,.84), (2.75,71,.18), (3,74,.80,.97,1.3)],
[(0,76,.44),(.5,78,.38,.76),(1,81,.68,1.01,.55),(1.75,78,.20), (2,76,.4),
 (2.5,74,.38,.95),(3,71,.68,.87),(3.75,74,.16,.76)],
[(0,76,1.68,.93,.69,1)],
[(0,78,.71,1,.60),(.75,76,.20),(1,74,.42),(1.5,76,.36,.83),
 (2,78,.41,.97), (2.5,81,.47,.84,1.4), (3,83,.74,1.03,.53),(3.75,81,.20)],
[(0,78,.45,.92),( .5,81,.42,.83),(1,83,.66,.92,.9),(1.75,78,.24,.91),
 (2,81,1.35,1,.48),(3.5,78,.19,.83),(3.75,76,.18,.73)],
[(0,74,.38),( .5,76,.4,.83), (1,78,.4),(1.5,74,.43,.86),
 (2,71,.65,.9), (2.75,74,.20), (3,76,.58,.95,.5), (3.75,69,.20,.75)],
[(0,74,1.88,1,1.32,1)],
[(0,71,.76,.98,.82),(.75,74,.25,.94),(1,76,.49),(1.5,78,.44,.84),
 (2,81,.74,1.03,1.28),(2.75,78,.25,.85),(3,76,.48),(3.5,74,.43,.84)],
[(0,71,.72,.98),(.75,69,.25,.89),(1,74,1.43,1.05,1.87)],
[(0,78,.68,.94,.58),(.75,81,.22),(1,83,.91,.9,1.2),
 (2,81,.47),(2.5,78,.41,.87),(3,76,.69,.96,.8),(3.75,71,.2,.78)],
[(0,74,2.35,1.02,1.15,1)]]
for bar,parts in enumerate(tune):
    for off,key,dur,*extra in parts:
        b=bar*4+off+.043
        lv,slide,turn=(extra+[1,0,False][len(extra):])
        if bar < 4 or bar >= 10 or bar == 5 and off>=2:
            pipe(b,key,dur,lv*(.90 if bar>=4 else 1),slide,turn)
        if bar>=4:
            bow(b-.014,key-12,dur+.03,lv*(1 if bar in (4,5,6,7,8,9) else .66),slide)
# Last breaths of each phrase feature short instrumental answers.
for b,p,d,level,s in [(13.75,59,.25,.76,.35),(14,62,.49,.83,.57),
  (14.5,64,.45,.83,.2),(15,66,.64,.88,.98),(15.75,64,.23,.8,0),
  (25.04,78,.39,.68,.77),(25.55,74,.34,.55,.4),(26.04,71,.7,.62,.68),
  (26.8,74,.17,.62,0),(27.06,76,.62,.68,.78)]:
    if b<16: bow(b,p,d,level,s)
    else: pipe(b,p,d,level,s)
for b,p,d,level,s in [(30,69,.48,.77,.87),(30.52,71,.39,.71,.2),(31,74,.72,.82,.8),
  (34,81,.65,.72,.86),(34.78,78,.19,.61,0),(35,76,.37,.72,.15),(35.52,74,.38,.68,.27),
  (38.56,74,.34,.69,.5),(39.03,76,.70,.72,.71)]:
    pipe(b,p,d,level,s)

# Harmony, two beats per cell: bass, picked fifth, quiet bowed chord.
D=(38,45,54,57,62); Bm=(35,42,54,59,62); G=(43,38,55,59,62)
A=(33,40,52,57,61); As=(33,40,52,57,62); Em=(40,47,55,59,64)
Fs=(42,45,54,57,62); Gb=(35,43,55,59,62)
harmony=[D,D,Bm,G,Fs,Em,As,A,D,Fs,G,A,Bm,Em,D,D,G,As,Gb,D,G,A,D,D]
for i,cell in enumerate(harmony):
    b=i*2
    root,fifth,*tones=cell
    amt=.86 if i%2 else 1
    bass(b,root,amt)
    if i not in (7,15,23): bass(b+1,fifth,.60)
    for k,p in enumerate(tones):
        if i>0 and cell==harmony[i-1] and i%2: continue
        hold=3.94 if i%2==0 and harmony[i+1]==cell else 1.93
        strings(b,p,hold, (.65,.64,.55)[k]*(.96 if i<16 else 1.1))
    for j in [0,1]:
        if i in (7,15,23) and j: continue
        pluck(b+j+.47,tones[(j+i)%2],.82 if j else .71)
        pluck(b+j+.485,tones[2],.52)
    if i not in (6,7,14,15,19,22,23):
        for j,ix in enumerate([0,2,1,2]):
            hammer(b+.5*j+.01,tones[ix]+12,(.44,.35,.36,.29)[j]*rng.uniform(.92,1.07),.78)
    drum(b,.71*amt)
    if i%4 not in (3,): drum(b+1,.37)
    for j in range(2):
        if i==23 and j: continue
        block(b+j+.53,.48 if j==0 else .62)
        airbrush(b+j+.514,.67)
        if j and i%4<3: airbrush(b+j+.76,.40)
    if i%4==3:
        drum(b+1,.5); drum(b+1.51,.31); drum(b+1.77,.47)
for b,pitches in [(13,[69,74,76,78,81,78,76,74,69,71,74,76]),
                  (29,[66,69,74,76,78,76,74,69,66,69,71,74]),
                  (37.5,[69,74,76,78,81,78,76,74,76]),
                  (45,[74,78,81,78,74,69,66,62])]:
    for j,p in enumerate(pitches):
        hammer(b+.25*j,p,(.69 if j%2==0 else .48),.85)
for b,g in [(.025,.80),(8.01,.45),(15.03,.41),(16.02,.68),(24.02,.43),
            (31.03,.48),(32,.58),(40.04,.69),(44.02,.54)]:
    gong(b, g, small=(b%16)>.5 and b!=44.02)

# Small cymbal replies, thin brass rim with a quick finger choke.
def cymbal(b,gain,long):
    t=span(1.42 if long else .47)
    x=air(t,3450,8890)*.67+air(t,1840,5580)*.28
    for ratio in [1,1.04,1.935,2.37,2.55,2.69,2.831,3.19,4.37,5.12,5.981]:
        x+=.19*np.sin(tau*ratio*(1410*t+.32*np.sin(27*t))+rng.uniform(0,tau))
    put(b,x*pulse(t,.001,.007,.18 if long else .068),gain*.081,.8)
for b,gain in [(0,.85),(7.51,.38),(8,.55),(14,.46),(16,.69),
               (19.53,.27),(23.52,.30),(24,.54),(29,.34),
               (32,.72),(35.52,.37),(39.5,.46),(40,.69),(43.53,.37),(44,.81)]:
    cymbal(b+.022,gain,gain>=.5)
for bar in (1,3,6,8,9,10):
    block(bar*4+1.35,.34)
    block(bar*4+3.27,.4)
    if bar in (3,6,9):
        drum(bar*4+3.25,.32)
        drum(bar*4+3.72,.29)
for b in [6.5,14.5,23,30,39.5,42.5]:
    gong(b,.36,True)

# Cyclic room and broadcast chain; all note tails wrap into the next downbeat.
t=span(1.61)
ir=filter_(rng.normal(size=len(t)),[230,4250]) * np.exp(-t/.231)*np.minimum(1,t/.040)
ir[:round(.026*rate)]=0
ir*=.29/np.linalg.norm(ir)
for s,g in [(.013,.18),(.028,-.13),(.036,.089),(.053,-.102),(.082,.07)]:
    ir[int(s*rate)]+=g
def circular(x,f):
    return np.fft.irfft(np.fft.rfft(x)*np.fft.rfft(f,n=N))
x=mix+circular(wet,ir)
def color(x,band,mode='bandpass',order=2):
    return filter_(np.r_[x[-rate:],x],band,mode,order)[rate:]
x=color(x,[128,6410],order=3)
x=.85*x+.18*color(x,[203,740])-.19*color(x,[1930,3700])
x=np.tanh(1.55*x)
x+=.00084*np.sin(tau*50*clock)+.00058*color(rng.normal(size=N),[420,6490])
ix=(np.arange(N)+4.1*np.sin(tau*7*clock/(N/rate))+.6*np.sin(tau*131*clock/(N/rate)))%N
x=np.interp(ix,np.arange(N+1),np.r_[x,x[0]])
x=color(x,[103,6110],order=2)
x*=.093/np.sqrt(np.mean(x*x))
# Place the splice before the first attack and at a quiet zero crossing.
x=np.roll(x,round(.026*rate))
seam=np.argmin(np.abs(x[:390])+.16*np.abs(np.diff(x[:391])))
x=np.roll(x,-seam)
assert np.max(abs(x))<.82
dest=Path('spring-film-music.mp3')
subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-f','f32le',
    '-ar',str(rate),'-ac','1','-i','pipe:0','-c:a','libmp3lame','-b:a','56k',
    '-metadata','title=窗纸透着光','-metadata','artist=LVYOU.APP','-write_xing','1',str(dest)],
    input=x.astype('<f4').tobytes(),check=True)
print(dest, dest.stat().st_size, 'bytes,',N/rate,'seconds, peak:',round(np.max(abs(x)),4))
