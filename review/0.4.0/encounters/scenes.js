const strides={walk:'First step',run:'Run',sprint:'Sprint',turn:'Turn',slow:'Walk again',stop:'Stop'}
const handoff={door:'At the door',handoff:'Pull the driver out',wheel:'At the wheel'}
const search={hide:'First search',spotted:'Spotted',hideAgain:'Last search',end:'All clear'}

export const scenes={
  back:{
    start:'bench',pair:true,
    title:'From behind',
    copy:'Follow the shoulders and hips. The right arm comes forward with the left leg. As the player heads round the corner, the shoulders turn and the upper body leans into the bend.',
    cues:strides
  },
  side:{
    start:'bench',pair:true,
    title:'From the side',
    copy:'Watch the shoe nearest the camera against the paving joints. The character’s weight passes over that foot before the heel lifts. At a sprint both shoes leave the ground. At the stop the feet settle separately.',
    cues:strides
  },
  fight:{
    start:'foot',
    title:'The pedestrian fights back',
    copy:'The first counter lands. Watch for the raised fist before the next swing. A sidestep takes the player out of reach and Backspace ends the fight.',
    cues:{punch:'Punch',retaliation:'Turns back',hit:'First hit',dodge:'Dodge',end:'Surrender',cell:'In the cell'}
  },
  call:{
    start:'foot',
    title:'From a phone call to five stars',
    copy:'The witness runs out of reach and calls the police. Officers pull up, leave their cars and give chase. Fighting back brings three more units. The player raises both hands and goes to سجن عكاشة with the same 240 DH.',
    cues:{punch:'Punch',flee:'Witness runs',call:'Call begins',connected:'Police respond',doorOpen:'Door opens',approach:'On foot',warning:'Wind-up',hit:'Hit',counter:'Third star',fourth:'Fourth star',fifth:'Fifth star',fiveUnits:'Fifth unit',end:'Surrender',cell:'In the cell'}
  },
  cover:{
    start:'foot',
    title:'Behind the building',
    copy:'Watch the blue areas on the map. The player waits behind a corner, steps back into view and draws the officers out again. After a second sighting the player reaches cover for ten uninterrupted seconds.',
    cues:{...search,hide2:'Second search',spotted2:'Spotted again'}
  },
  down:{
    start:'foot',
    title:'The officers win',
    copy:'Watch the player’s health drop with each hit. The third blow brings it to zero. The officers stop attacking and the player wakes up inside سجن عكاشة.',
    cues:{call:'Police call',connected:'Patrol arrives',approach:'On foot',warning:'Warning',hit:'First hit',end:'Defeat',cell:'In the cell'}
  },
  compact:{
    start:'diouri-corner',
    title:'The driver calls for help',
    copy:'Watch the hands, door and driver through the whole transfer. The player takes the same car onto the street as the displaced driver gets away and calls the police. Look behind the compact as it brakes. The patrol stops beside the bus and an officer gets out.',
    cues:{...handoff,flee:'Driver runs',call:'Starts calling',connected:'Police respond',moving:'Drive away',arrival:'Patrol stops',end:'Surrender',cell:'In the cell'}
  },
  taxi:{
    start:'qadissia',
    title:'A taxi driver fights back',
    copy:'The driver comes back to the open door and then strikes at the window. Follow the taxi on the map. A patrol sees it again before the player finds a second hiding place and waits out the search.',
    cues:{...handoff,retaliation:'Driver turns',window:'At the window',moving:'Drive away',...search}
  },
  stop:{
    start:'station',
    title:'A one-star arrest',
    copy:'A witness sees the driver reverse into an obstacle. The driver stops. Watch the five-second countdown, then check the 240 DH balance after the arrest.',
    cues:{first:'One star',stopped:'Stop',end:'Arrest',cell:'In the cell'}
  },
  win:{
    start:'foot',
    title:'The player wins',
    copy:'Watch the health bars after the first exchange. Both sides regain health during the break. Each officer stays down at zero. When the fifth falls, the stars clear and the player walks free.',
    cues:{punch:'Punch',connected:'Police respond',hit:'Player hurt',counter:'Officer hurt',recover:'Both recovering',knockout:'First knockout',end:'All five down'}
  }
}
