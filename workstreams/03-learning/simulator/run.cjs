const {sweep,recommend}=require('./engine.cjs');
const args=process.argv.slice(2);if(args.length>4)throw Error('usage: node run.cjs [days] [budget] [seed] [truth]');const [days='120',budget='250',seed='42',truth='exponential']=args;const results=sweep({days:Number(days),budget:Number(budget),seed:Number(seed),truth});console.log(JSON.stringify({results,recommendation:recommend(results)},null,2));
