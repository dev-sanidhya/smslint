const T=require('./mktest.js')(__dirname);const {ctx}=T;
const c=t=>ctx.classify(t);
T.eq('plain ascii is GSM-7',c('Hello there').encoding,'GSM-7');T.eq('gsm length',c('Hello there').length,11);
T.eq('extension characters count double',c('a{b}').length,6);T.eq('euro counts double',c('€5').length,3);
T.eq('smart quote forces UCS-2',c('We’ll see you').encoding,'UCS-2');T.eq('offending character reported',c('We’ll').bad,['’']);
T.eq('emoji forces UCS-2',c('hi 😀').encoding,'UCS-2');T.eq('emoji is two code units',c('😀').length,2);
T.eq('hindi forces UCS-2',c('नमस्ते').encoding,'UCS-2');
// known segment boundaries
const seg=(n,ch)=>ctx.segments(c(new Array(n+1).join(ch||'a')));
T.eq('160 gsm is one segment',seg(160),1);T.eq('161 gsm is two',seg(161),2);T.eq('306 gsm is two',seg(306),2);T.eq('307 gsm is three',seg(307),3);
T.eq('70 unicode is one',seg(70,'é’'.charAt(1)),1);T.eq('71 unicode is two',seg(71,'’'),2);T.eq('134 unicode is two',seg(134,'’'),2);T.eq('135 unicode is three',seg(135,'’'),3);
T.eq('empty message bills nothing',ctx.segments(c('')),0);
T.eq('quote fix',ctx.suggestFix('’'),"'");T.eq('dash fix',ctx.suggestFix('–'),'-');T.eq('no fix for emoji',ctx.suggestFix('😀'),null);
// quiet hours: send at 03:30 UTC
const q=ctx.quietHits(JSON.parse(ctx.SAMPLE_INPUTS[1]));
T.eq('new york is 22:30 local',q[0].local,22.5);T.eq('new york is quiet',q[0].quiet,true);
T.eq('london is 03:30 local and quiet',q[1].quiet,true);T.eq('mumbai is 09:00 local and fine',[q[2].local,q[2].quiet],[9,false]);
T.eq('offset wraps past midnight',ctx.quietHits({sendAtUtc:'2026-12-02T22:00',recipients:[{name:'x',utcOffset:5}]})[0].local,3);
T.eq('offset wraps before midnight',ctx.quietHits({sendAtUtc:'2026-12-02T02:00',recipients:[{name:'x',utcOffset:-5}]})[0].local,21);
T.eq('boundary: 08:00 is not quiet',ctx.quietHits({sendAtUtc:'2026-12-02T08:00',recipients:[{name:'x'}]})[0].quiet,false);
T.eq('boundary: 21:00 is quiet',ctx.quietHits({sendAtUtc:'2026-12-02T21:00',recipients:[{name:'x'}]})[0].quiet,true);
// the sample
const r=ctx.lint(ctx.SAMPLE_INPUTS[0],JSON.parse(ctx.SAMPLE_INPUTS[1]));
T.eq('sample is UCS-2',r.classification.encoding,'UCS-2');T.eq('sample recipients',r.recipients,9900);T.truthy('sample cost is segments x recipients x price',Math.abs(r.cost-r.segments*9900*0.0075)<1e-9);
const titles=r.flags.map(f=>f.title);
T.truthy('flags missing opt-out',titles.indexOf('No opt-out instruction')>-1);T.truthy('flags unicode',titles.some(t=>t.indexOf('Unicode')===0));T.truthy('flags quiet hours',titles.some(t=>t.indexOf('quiet hours')>-1));T.truthy('flags shortener',titles.indexOf('Public link shortener')>-1);
T.eq('quiet group count',r.quiet,2);
T.truthy('unicode flag suggests replacements',r.flags.find(f=>f.title.indexOf('Unicode')===0).text.indexOf("’ -> '")>-1);
// a clean message
const clean=ctx.lint('Your order shipped. Reply STOP to opt out.',{sendAtUtc:'2026-12-02T15:00',recipients:[{name:'x',utcOffset:0,count:10}],pricePerSegment:0.01});
T.eq('clean message has no flags',clean.flags.length,0);T.near('clean cost',clean.cost,0.1,1e-9);
T.truthy('shouting is flagged',ctx.lint('BUY NOW BEFORE THE SALE ENDS TONIGHT STOP',{}).flags.some(f=>f.title==='Mostly capital letters'));
const out=ctx.run(ctx.SAMPLE_INPUTS);T.eq('five stats',out.stats.length,5);T.eq('clean run',ctx.run(['Reply STOP to opt out. Hi.','{"sendAtUtc":"2026-12-02T15:00","recipients":[{"name":"x","utcOffset":0}]}']).items[0].sev,'ok');
T.truthy('bad json',ctx.run(['hi','{x']).error.indexOf('valid JSON')>-1);T.eq('empty message',ctx.run(['  ','{}']).error,'Type a message.');
T.done();
