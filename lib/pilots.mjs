// Standalone starter block, also usable when optional recipe packs are absent.
function pilot(id,title,kind,cast,beats,guidance,dialogue) {
  return {id:`pier-${id}`,title,kind,cast,beats,guidance,lines:dialogue.map(([speaker,text,shot='auto'])=>({speaker,text,shot,duration:Math.max(3,Math.ceil(text.length/15))}))};
}
const pair=['Pip Vale','Jo Marin'];
export const pilots=[
  pilot('launch','The night the pier rang','news',['Mara Finch','Jo Marin'],['Lead','Witness','Public notice'],
    'Open on the change in town. Attribute the strange detail to the witness, then sign off with a practical notice.',[
      [0,'From Lantern Bay: the long-silent fog bell rang at midnight.','wide'],
      [0,'Jo, you were closing the pier. What did you hear?'],
      [1,'Three deep notes. Then someone called out, “One more!”'],
      [0,'The pier reopens at noon. The bell has declined an encore.','left']]),
  pilot('guest','After the last ferry','talk',pair,['Cold open','Guest story','Reveal'],
    'Leave a beat after the reveal. The host wants a ghost story. The guest wants a lift home.',[
      [0,'Jo Marin, the only person in town who can sell tickets to a fog bank.','wide'],
      [1,'They’re ferry tickets, Pip. There’s usually a boat.'],
      [0,'You brought us a recording of the mystery bell?'],
      [1,'Better. I brought the person who rang it.'],
      [0,'Then where are they?','left'],
      [1,'Under your chair. Do you have any fish?','wide']]),
  pilot('seal','Please hold for a seal','comedy',pair,['Problem','Escalation','Payoff'],
    'Play the ridiculous request straight. Cut to the listener before the final line.',[
      [1,'The aquarium says we can keep him until morning.'],
      [0,'He’s eaten my cue cards. How do I introduce the next act?'],
      [1,'Ask him to clap.'],
      [0,'He only claps for sardines.','left'],
      [1,'Pip, so did your last studio audience.','wide']]),
  pilot('tide','A rope at low tide','documentary',['Mara Finch','Sol Bay'],['Question','Evidence','Limits'],
    'Show how a physical clue changes a theory. Put a limit on the conclusion.',[
      [0,'How did a seal ring a bell twelve feet above the water?'],
      [1,'Look at the maintenance log. The old rope was replaced last week.'],
      [0,'And the new one?'],
      [1,'Six yards longer. At high tide, a loop hangs just above the waves.'],
      [0,'That explains how. Why three notes? That part is still a mystery.']]),
  pilot('quiz','Three bells for breakfast','game',['Sol Bay','Pip Vale'],['Rules','Challenge','Score'],
    'Give viewers time to answer. State the score before and after the challenge.',[
      [0,'One point each. Last question wins the Lantern Bay breakfast hamper!','wide'],
      [0,'Which local performer made their radio debut at midnight?'],
      [1,'The seal. Final answer.'],
      [0,'Correct! Two points to one. You win a whole crate of…'],
      [1,'Please don’t say sardines.','right'],
      [0,'Your new agent already took his ten percent.','wide']])
];
