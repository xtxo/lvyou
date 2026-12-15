// LVYOU — original volumetric cumulus renderer. Off-line orthographic pass.
// Build: g++ -O3 -fopenmp -std=c++17 render.cpp -o render
#include <cmath>
#include <cstring>
#include <algorithm>
#include <vector>
#include <random>
#include <cstdio>
using namespace std;
constexpr int W=920,H=514,D=208;
float n[128][128][128]; // seeded value volume
inline float mixf(float a,float b,float t){return a+(b-a)*t;}
inline float sat(float x){return clamp(x,0.f,1.f);}
inline float smooth(float x){return x*x*(3.f-2.f*x);}
inline float noise(float x,float y,float z){
    int i=(int)floorf(x), j=(int)floorf(y), k=(int)floorf(z);
    float a=smooth(x-i),b=smooth(y-j),c=smooth(z-k);
    int u=(i+1)&127,v=(j+1)&127,w=(k+1)&127;i&=127;j&=127;k&=127;
    return mixf(mixf(mixf(n[k][j][i],n[k][j][u],a),mixf(n[k][v][i],n[k][v][u],a),b),
                mixf(mixf(n[w][j][i],n[w][j][u],a),mixf(n[w][v][i],n[w][v][u],a),b),c);
}
inline float fBm(float x,float y,float z){
    float s=0.f,am=.62f;
    for(int i=0;i<7;i++){
        s+=noise(x,y,z)*am;
        float xr=1.67f*x-1.08f*y;
        y=1.67f*y+1.08f*x+19; x=z*1.99f-17; z=xr-5;
        am*=.61f;
    }
    return s;
}
inline float speckle(float x,float y,float z) {
    return noise(x,y,z)+.55f*noise(2.19f*y,2.19f*z,2.19f*x);
}
struct Bubble{float x,y,z,r,h,d;};
struct Sample{float rho,tau;};
Sample volume[H][D][W];
unsigned char pixels[H][W][4];
int main(int argc,char**argv){
 int seed=argc>1?atoi(argv[1]):1;
 mt19937 gen(748234+seed*12);uniform_real_distribution<float> rand(0.f,1.f);
 for(auto& h:n)for(auto& row:h)for(auto& el:row)el=rand(gen)*2-1;
 vector<Bubble> peaks;
 if(seed==1)peaks={{.222,.45,0,.152,.18,.146},{.315,.619,-.025,.166,.25,.175},{.44,.536,.04,.17,.17,.14},{.536,.415,.034,.131,.13,.17},{.635,.392,.018,.116,.104,.12},{.752,.32,-.04,.113,.11,.085},{.826,.297,.02,.077,.074,.092}};
 if(seed==2)peaks={{.19,.365,.01,.107,.126,.112},{.316,.421,-.015,.145,.148,.14},{.406,.49,.04,.191,.207,.14},{.53,.515,-.052,.143,.152,.139},{.584,.604,.025,.162,.176,.16},{.707,.403,0,.130,.134,.13},{.812,.302,.018,.109,.081,.078}};
 if(seed==3)peaks={{.174,.34,-.035,.103,.107,.14},{.264,.443,.01,.118,.123,.18},{.388,.386,-.025,.107,.127,.12},{.513,.331,-.035,.167,.091,.14},{.631,.42,-.012,.1,.114,.14},{.729,.34,.02,.111,.079,.14},{.805,.315,.04,.079,.048,.14}};
 // Ellipsoid clusters: overlapping rounded lobes grow upward from a condensation shelf.
 vector<Bubble> all;
 all.push_back({.495,.269,0,.405,.138,.161});
 for(Bubble p:peaks){
    all.push_back(p);
    for(int k=0;k<8;k++){
      float a=6.283f*(k+rand(gen))/8.f, amp=rand(gen)*.36f+.64f;
      float r=p.r*(rand(gen)*.235f+.245f);
      all.push_back({p.x+cosf(a)*p.r*amp,p.y+sinf(a)*p.h*amp,p.z+(rand(gen)-.55f)*1.65f*p.d,r,r*(1.3f+rand(gen)*.7f),r});
    }
 }
 for(auto &p:all){
   p.x*=W; p.y*=H; p.z*=W; p.r*=W; p.h*=H; p.d*=W;
 }
 // Sparse slabs; use RPP = 1 volume unit per transverse pixel, 2 in depth.
 #pragma omp parallel for schedule(dynamic)
 for(int i=0;i<H;i++){
    float y=i;
    for(int j=0;j<D;j++){
      float z=float(j-D/2)*2;
      Sample *line=volume[i][j];
      for(auto& p:all){
        float r=(y-p.y)/p.h,t=(z-p.z)/p.d,s2=r*r+t*t;
        if(s2>3.7f)continue;
        int u=max(0,int(p.x-p.r-45)),v=min(W,int(p.x+p.r+46));
        for(int k=u;k<v;k++){
           float a=(k-p.x)/p.r;
           float sd=(1.f-a*a-s2)*p.r*.5f;
           line[k].tau=max(line[k].tau,sd+48.f);
        }
      }
      for(int k=0;k<W;k++){
        float sd=line[k].tau-48;
        if(sd<-41)continue;
        float x=k;
        float mx=speckle(x*.021f,y*.021f,z*.021f),my=speckle(z*.02f+41,x*.02f,y*.02f),mz=speckle(y*.02f,z*.02f+8,x*.02f);
        float curl=fBm((x+mx*8)*.019f,(y+my*8)*.019f,(z+mz*8)*.019f);
        float fine=fBm(x*.082f,y*.082f,z*.082f);
        float raw=sd+35.f*curl+13.f*fine+6.f*noise(x*.009f,y*.009f,z*.009f);
        float base=y-H*.169f+28.f*speckle(x*.011f,y*.011f,z*.011f)+18.f*fine;
        float a=smooth(sat((min(raw,base)+7.f)*.041f));
        a*=smooth(sat(min({x,W-x,y,H-y,D-abs(z)})/36.f));
        line[k].rho=a*(.065f+.037f*sat(fine+.3f));
      }
    }
 }
 // Swept shadow integral, warm key from the right with a little backlight.
 for(int i=H-1;i>=0;i--){
   for(int j=D-1;j>=0;j--){
     for(int k=W-1;k>=0;k--){
       Sample &s=volume[i][j][k];
       if(i==H-1||j==D-1||k==W-1)s.tau=0;
       else{
         Sample *a=volume[i+1][j]+k,*b=volume[i+1][j+1]+k;
         s.tau=1.5f*s.rho+mixf(mixf(a[0].tau,a[1].tau,.875f),mixf(b[0].tau,b[1].tau,.19f),.36f);
       }
     }
   }
 }
 // Integrate direct radiance, forward-scattered fringe, low-frequency ambient bounce.
 #pragma omp parallel for
 for(int i=0;i<H;i++)for(int k=0;k<W;k++){
    float y=float(i)/H;float r=0,g=0,b=0,T=1;
    for(int j=0;j<D&&T>.002f;j++){
       Sample s=volume[i][j][k];if(s.rho<.0001f)continue;
       float d=1-expf(-2.15f*s.rho),energy=d*T;
       float lit=.49f*expf(-s.tau*.76f)+.29f*expf(-s.tau*.19f)+.41f*expf(-s.tau*.054f);
       float sky=smooth(sat((y-.14f)*1.6f));
       float scatter=1-expf(-1.4f*lit);
       r+=energy*(95.f+36.f*sky+184*scatter);
       g+=energy*(133.f+28.f*sky+133*scatter);
       b+=energy*(185.f+14.f*sky+65*scatter);
       T*=1-d;
    }
    auto *out=pixels[H-1-i][k];if(T>=1)continue;
    float a=1-T;
    out[0]=min(255.f,r/a);out[1]=min(255.f,g/a);out[2]=min(255.f,b/a);out[3]=255.f*a;
 }
 fwrite(pixels,1,sizeof(pixels),stdout);
}
