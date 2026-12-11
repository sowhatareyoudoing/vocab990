export function candidateIdentity(namespace,index){
  const suffix=namespace+(index+1).toString(16).padStart(12,"0");
  return {lexemeId:"lex_"+suffix,senseId:"sen_"+suffix,cardId:"crd_"+suffix};
}
