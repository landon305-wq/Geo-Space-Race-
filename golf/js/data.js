// Fore! — the bank of things (everyday things nearly everyone knows) and the yes/no questions about them.
// Each line: name | other accepted answers | category | tags.  "~tag" means "sometimes", "!tag" removes a default.
// Sizes: s1 fits in a pocket, s2 one hand, s3 one person can lift, s4 too heavy to lift but not bigger than a person,
//        s5 bigger than a person, >5 bigger than a car, >6 bigger than a house.
(function () {
const RAW = `
dog|puppy,doggy|animal|mammal pet fur legs legs4 tail noise eatmeat ~danger indoor swim brown ~black ~white s3
cat|kitten,kitty|animal|mammal pet fur legs legs4 tail noise eatmeat indoor ~black ~white ~orange ~gray ~brown s3
horse|pony|animal|mammal farm fur legs legs4 tail noise ride brown ~black ~white s5
cow|cattle,bull|animal|mammal farm fur legs legs4 tail noise black white spots s5
pig|hog,piglet|animal|mammal farm legs legs4 tail noise pink s4
chicken|hen,rooster|animal|bird farm feathers legs ~fly eggs noise white ~brown s3
sheep|lamb|animal|mammal farm fur legs legs4 tail noise white s4
duck|ducks|animal|bird ~farm wild feathers legs fly swim water eggs noise ~white ~brown ~green s3
rabbit|bunny|animal|mammal pet ~wild fur legs legs4 tail ~indoor white ~brown ~gray s2.5
mouse|mice|animal|mammal wild ~pet fur legs legs4 tail ~noise ~indoor gray ~brown ~white s1
elephant|elephants|animal|mammal wild zoo legs legs4 tail noise swim ~danger gray s5.5
lion|lioness|animal|mammal wild zoo fur legs legs4 tail noise eatmeat danger brown ~yellow ~orange s5
tiger|tigers|animal|mammal wild zoo fur legs legs4 tail noise eatmeat danger stripes swim orange black ~white s5
giraffe|giraffes|animal|mammal wild zoo fur legs legs4 tail spots yellow brown s5.5
zebra|zebras|animal|mammal wild zoo fur legs legs4 tail stripes black white s5
monkey|ape,chimp,chimpanzee|animal|mammal wild zoo fur legs tail noise brown s3
bear|grizzly,grizzly bear,polar bear|animal|mammal wild zoo fur legs legs4 ~tail noise eatmeat danger swim brown ~black ~white s5
snake|python,cobra|animal|reptile wild ~pet ~zoo scales tail eggs eatmeat ~danger ~swim ~noise green ~brown ~black s3
frog|toad|animal|reptile wild swim water legs eggs noise ~eatmeat green ~brown s1.5
turtle|tortoise|animal|reptile wild ~pet ~zoo scales legs legs4 tail eggs swim water ~ocean green ~brown s2.5
shark|sharks|animal|fish wild ~zoo ocean swim water ~scales tail eggs eatmeat danger gray ~white s5
whale|whales|animal|mammal wild ocean swim water tail noise gray ~blue ~black s6
dolphin|dolphins|animal|mammal wild ~zoo ocean swim water tail noise eatmeat gray s5
goldfish|fish|animal|fish pet indoor water swim scales tail eggs orange ~yellow s1
penguin|penguins|animal|bird wild zoo feathers legs swim water ~ocean eggs eatmeat noise black white s3
owl|owls|animal|bird wild feathers fly legs eggs eatmeat noise brown ~white ~gray s2.5
eagle|bald eagle,hawk|animal|bird wild feathers fly legs eggs eatmeat ~danger brown white s3
butterfly|butterflies|animal|bug wild fly legs eggs colorful ~orange ~yellow ~blue s1
bee|bumblebee,honeybee|animal|bug wild fly legs eggs noise ~danger stripes yellow black s1
spider|spiders|animal|bug wild legs eggs eatmeat ~danger ~indoor black ~brown s1
ant|ants|animal|bug wild legs eggs black ~red ~brown s1
kangaroo|kangaroos|animal|mammal wild zoo fur legs tail brown s4.5
crocodile|alligator,croc,gator|animal|reptile wild zoo scales legs legs4 tail swim water eggs eatmeat danger noise green ~brown s5.5
octopus|octopuses|animal|wild ocean swim water ~legs eatmeat ~danger ~red ~orange ~pink s3
deer|reindeer,fawn|animal|mammal wild fur legs legs4 tail brown ~spots s5
apple|apples|food|fruit sweet tree round red ~green ~yellow kitchen s2
banana|bananas|food|fruit sweet tree peel ~breakfast yellow kitchen s2
orange|oranges|food|fruit sweet tree peel round ~breakfast orange kitchen s2
strawberry|strawberries|food|fruit sweet ~dessert red kitchen s1
grapes|grape|food|fruit sweet green ~purple kitchen s2
watermelon|watermelons|food|fruit sweet ~cold green ~red kitchen s3
lemon|lemons|food|fruit tree yellow ~peel kitchen s2
pineapple|pineapples|food|fruit sweet ~sharp yellow ~brown kitchen s2.5
carrot|carrots|food|veg ~cook orange kitchen s2
potato|potatoes|food|veg cook ~peel brown kitchen s2
broccoli|brocolli|food|veg ~cook green kitchen s2
corn|corn on the cob|food|veg cook ~hot yellow kitchen s2
tomato|tomatoes|food|~fruit ~veg round red kitchen s2
onion|onions|food|veg peel ~cook round ~white ~brown ~purple kitchen s2
pizza|pizzas|food|mm fastfood hot cook cheesy dough ~meat salty ~round ~kitchen s2.5
hamburger|burger,cheeseburger|food|mm fastfood hot cook meat fromanimal dough ~cheesy salty round brown ~kitchen s2
hot dog|hotdog,hot dogs,hotdogs|food|mm fastfood hot cook meat fromanimal dough salty brown ~red ~kitchen s2
french fries|fries,chips|food|mm fastfood hot cook salty yellow ~kitchen s2
ice cream|icecream,ice cream cone|food|mm dessert sweet cold dairy fromanimal ~white ~brown ~pink kitchen s2
cake|birthday cake,cupcake|food|mm dessert sweet cook dough ~dairy ~round ~white ~brown ~colorful kitchen s3
cookie|cookies,biscuit|food|mm dessert sweet cook dough round brown kitchen s1
chocolate|chocolate bar,candy bar|food|mm ~dessert sweet ~dairy brown kitchen s1
bread|loaf,toast|food|mm cook dough ~breakfast brown ~white kitchen s2.5
egg|eggs|food|fromanimal ~cook breakfast ~round white ~brown kitchen s1
cheese|cheddar|food|mm dairy fromanimal salty yellow ~white ~orange kitchen s2
popcorn|pop corn|food|mm ~salty ~hot cook white ~yellow kitchen s2
pancakes|pancake,waffles,waffle|food|mm breakfast ~sweet hot cook dough round brown ~yellow kitchen s2
spaghetti|pasta,noodles|food|mm hot cook dough ~meat ~cheesy yellow ~red kitchen s2
sandwich|sandwiches,sub|food|mm dough ~meat ~cheesy ~fromanimal kitchen s2
taco|tacos,burrito|food|mm ~fastfood ~hot cook meat fromanimal ~cheesy ~kitchen s2
donut|doughnut,donuts|food|mm sweet ~dessert ~breakfast cook dough round brown ~pink ~kitchen s1.5
cereal|cereals|food|mm breakfast ~sweet ~dairy kitchen s2
milk|chocolate milk|drink|dairy fromanimal cold ~breakfast white kitchen s2
coffee|latte,espresso|drink|mm hot breakfast brown ~black kitchen s2
orange juice|juice,oj|drink|mm sweet cold breakfast orange kitchen s2
soda|pop,cola,coke,soft drink|drink|mm sweet cold ~brown kitchen s2
tree|trees|plant|outdoor wood green brown s6
flower|flowers,rose,roses|plant|~indoor colorful ~red s1
cactus|cacti|plant|~indoor sharp green s3
grass|lawn|plant|green s1
sun|the sun|sky|hot light round yellow ~orange s9
moon|the moon|sky|round ~light white ~gray s9
chair|chairs|furniture|sit legs legs4 ~wood ~plastic ~metal daily ~kitchen ~school s3
table|tables,desk|furniture|legs legs4 wood ~metal ~plastic daily ~kitchen ~school s4
bed|beds|furniture|sit ~legs ~legs4 soft ~wood cloth daily bedroom s4.5
couch|sofa|furniture|sit soft cloth daily s4.5
lamp|lamps|furniture|elec light ~bedroom s3
door|doors|object|indoor wood ~metal opens handle daily s4
window|windows|object|indoor glass ~opens daily s4
mirror|mirrors|object|indoor glass bathroom ~bedroom daily s3
clock|clocks,alarm clock|object|indoor ~elec ~noise ~round ~school ~bedroom s2.5
toilet|toilets|object|indoor bathroom sit water ~opens ~handle white daily s4
bathtub|bath,bathtub|object|indoor bathroom water ~sit white s4.5
fork|forks|object|indoor kitchen eatwith metal ~plastic ~sharp handle daily gray s2
spoon|spoons|object|indoor kitchen eatwith metal ~plastic handle daily gray s2
knife|knives|object|indoor kitchen ~eatwith ~cookwith metal sharp handle danger gray s2
plate|plates,dish|object|indoor kitchen eatwith round daily white s2.5
cup|mug,cups|object|indoor kitchen eatwith ~handle ~glass ~plastic daily s2
frying pan|pan,skillet|object|indoor kitchen cookwith metal handle ~hot black s2.5
refrigerator|fridge,freezer|object|indoor kitchen elec cold opens handle ~noise ~light metal ~white ~gray daily s4
microwave|microwave oven|object|indoor kitchen elec cookwith ~hot opens buttons ~screen noise ~light metal ~black ~white s3
toaster|toasters|object|indoor kitchen elec cookwith hot ~breakfast ~noise metal gray s2.5
stove|oven|object|indoor kitchen ~elec cookwith hot ~opens metal s4
toothbrush|toothbrushes|object|indoor bathroom ~clean handle plastic daily ~colorful s2
soap|bar of soap|object|indoor bathroom clean daily ~white s1
towel|towels|object|indoor bathroom cloth soft daily ~white s2.5
pillow|pillows|object|indoor bedroom cloth soft daily white s2.5
blanket|blankets|object|indoor bedroom cloth soft s3
umbrella|umbrellas|object|outdoor opens handle ~cloth ~metal ~black s2.5
key|keys|object|metal daily ~gray ~yellow s1
scissors|pair of scissors|object|indoor metal sharp handle opens ~danger ~school ~kitchen s2
pencil|pencils|object|indoor write school wood ~sharp ~daily yellow s1
pen|pens|object|indoor write school plastic ~daily ~blue ~black s1
book|books|object|indoor paper school opens ~daily ~bedroom s2
backpack|book bag,bookbag|object|~wear school cloth opens s3
candle|candles|object|indoor light hot ~white s2
trash can|garbage can,bin,trash bin,garbage|object|~indoor ~outdoor ~plastic ~metal ~opens ~kitchen s3
broom|brooms|object|indoor clean handle ~wood ~plastic s3
light bulb|lightbulb,bulb|object|indoor elec light ~hot glass ~white s1.5
coin|coins,penny,quarter,nickel,dime|object|metal round ~gray ~yellow ~brown s1
hammer|hammers|tool|metal ~wood handle noise s2
house|home,houses|building|outdoor ~wood opens daily s6
tent|tents|object|outdoor cloth ~opens s4
phone|cell phone,cellphone,smartphone,iphone,mobile phone|electronic|screen ~buttons noise ~light daily glass ~metal black s1
tv|television,tv set,t.v.|electronic|screen noise light ~bedroom black s3
computer|laptop,pc|electronic|screen buttons ~noise ~daily ~school ~opens ~black ~gray s3
headphones|earbuds,earphones|electronic|~wear noise ~black ~white s2
camera|cameras|electronic|buttons ~screen ~light black s2
remote control|remote,tv remote|electronic|buttons plastic black s2
video game controller|controller,game controller,gamepad|electronic|toy buttons plastic ~black s2
watch|wristwatch,smartwatch|clothing|elec ~screen ~round ~metal ~daily ~noise s1
shoe|shoes,sneaker,sneakers,boot,boots|clothing|daily ~cloth ~rubber s2
sock|socks|clothing|cloth soft daily ~white s1
hat|cap,baseball cap|clothing|~cloth ~outdoor s2
shirt|t-shirt,tshirt,t shirt|clothing|cloth soft daily s2
pants|jeans,trousers|clothing|cloth daily ~blue s2
jacket|coat|clothing|cloth ~outdoor s2.5
glasses|eyeglasses,sunglasses|clothing|glass ~plastic ~metal ~daily s1
glove|gloves,mitten,mittens|clothing|~cloth soft ~outdoor s1
ring|rings|clothing|metal round ~yellow ~gray s1
dress|dresses|clothing|cloth ~colorful s2.5
car|cars|vehicle|wheels engine sit noise ~light daily metal s5
bicycle|bike,bikes,bicycles|vehicle|wheels sit metal ~sport s3
bus|school bus,buses|vehicle|wheels engine passengers sit noise metal ~school ~yellow s5.8
airplane|plane,jet,aeroplane,airplanes|vehicle|fly sky engine passengers sit noise ~wheels metal white s6.5
boat|ship,sailboat|vehicle|water ~engine ~passengers ~wood ~white s5
train|trains,subway|vehicle|wheels engine passengers sit noise metal s6.5
motorcycle|motorbike,motorcycles|vehicle|wheels engine sit noise metal ~black s4.5
helicopter|helicopters|vehicle|fly sky engine sit noise metal s5.5
skateboard|skateboards|vehicle|wheels toy ~sport wood s2.5
truck|trucks,pickup truck|vehicle|wheels engine sit noise metal s5.8
rocket|rocket ship,spaceship|vehicle|fly sky engine hot noise metal white s6.5
soccer ball|soccerball|toy|sport round ~rubber white black s2.5
basketball|basket ball|toy|sport round rubber orange s2.5
baseball bat|bat|toy|sport wood ~metal handle s2.5
golf ball|golfball|toy|sport round ~plastic white s1
kite|kites|toy|fly sky outdoor ~cloth ~plastic colorful s3
balloon|balloons|toy|round ~fly rubber colorful ~red s2
teddy bear|teddy,stuffed animal|toy|soft cloth ~fur bedroom brown s2
crayon|crayons|toy|write ~school colorful s1
guitar|guitars|instrument|noise wood ~elec ~handle brown s3
piano|pianos,keyboard|instrument|noise wood ~sit buttons black white s4.5
drum|drums|instrument|noise round ~wood s3
`;

// what each category means by default
const CAT = {
  animal: { says: 'an animal', def: 'animal alive outdoor' },
  food: { says: 'a food', def: 'eat food' },
  drink: { says: 'a drink', def: 'eat drink' },
  plant: { says: 'a plant', def: 'plant alive outdoor' },
  sky: { says: 'something in the sky', def: 'sky outdoor' },
  furniture: { says: 'furniture', def: 'mm furniture indoor' },
  object: { says: 'an everyday object', def: 'mm' },
  tool: { says: 'a tool', def: 'mm tool' },
  building: { says: 'a building', def: 'mm building' },
  electronic: { says: 'an electronic', def: 'mm elec indoor' },
  clothing: { says: 'something you wear', def: 'mm wear' },
  vehicle: { says: 'a vehicle', def: 'mm vehicle ride outdoor' },
  toy: { says: 'a toy or sports thing', def: 'mm toy' },
  instrument: { says: 'a musical instrument', def: 'mm music' },
};

const THINGS = RAW.trim().split('\n').map(line => {
  const [name, alias, cat, tags] = line.split('|');
  const t = {};
  for (const w of CAT[cat].def.split(' ')) t[w] = 'y';
  let size = 3;
  for (const w of tags.trim().split(/\s+/)) {
    if (/^s[\d.]+$/.test(w)) { size = +w.slice(1); continue; }
    if (w[0] === '!') delete t[w.slice(1)];
    else if (w[0] === '~') t[w.slice(1)] = 's';
    else t[w] = 'y';
  }
  return { name, alias: alias ? alias.split(',').map(a => a.trim()).filter(Boolean) : [], cat, t, size };
});

// Questions. "t" checks a tag; "f" computes the answer ('y' yes, 'n' no, 's' sometimes).
const sz = (fn) => (x) => (fn(x.size) ? 'y' : 'n');
const any = (...tags) => (x) => (tags.some(k => x.t[k] === 'y') ? 'y' : tags.some(k => x.t[k] === 's') ? 's' : 'n');
const Q = [
  // ---- the big picture
  ['g', 'animal', 'Is it an animal?', 'creature beast'],
  ['g', 'plant', 'Is it a plant?', 'grow'],
  ['g', 'alive', 'Is it alive?', 'living life breathe'],
  ['g', 'eat', 'Can you eat or drink it?', 'food edible eat drink meal snack'],
  ['g', 'mm', 'Is it made by people?', 'man made manmade built human factory invented'],
  ['g', 'vehicle', 'Is it a vehicle?', 'transport transportation travel'],
  ['g', 'wear', 'Do you wear it?', 'clothes clothing outfit wearable'],
  ['g', 'elec', 'Does it use electricity or batteries?', 'electric electronic power plug battery charge tech technology'],
  ['g', 'furniture', 'Is it furniture?', 'furnishing'],
  ['g', 'tool', 'Is it a tool?', 'tools'],
  ['g', 'toy', 'Is it a toy or used in sports?', 'toys play game games sport sports'],
  ['g', 'music', 'Is it a musical instrument?', 'instrument music play song'],
  ['g', 'sky', 'Is it found in the sky?', 'up above space'],
  ['g', 'daily', 'Do most people use it every day?', 'everyday common use often'],
  // ---- where
  ['w', 'indoor', 'Is it usually found inside?', 'indoors inside house home'],
  ['w', 'outdoor', 'Is it usually found outside?', 'outdoors outside nature'],
  ['w', 'kitchen', 'Would you find it in a kitchen?', 'kitchen'],
  ['w', 'bathroom', 'Would you find it in a bathroom?', 'bathroom restroom'],
  ['w', 'bedroom', 'Would you find it in a bedroom?', 'bedroom'],
  ['w', 'school', 'Would you find it at school?', 'school classroom class'],
  ['w', 'farm', 'Would you find it on a farm?', 'farm barn'],
  ['w', 'zoo', 'Would you see it at a zoo?', 'zoo'],
  ['w', 'water', 'Does it live in or go on water?', 'water lake river sea wet'],
  ['w', 'ocean', 'Does it live in the ocean?', 'ocean sea marine'],
  // ---- size
  ['s', 'pocket', 'Can it fit in your pocket?', 'pocket tiny small little', sz(s => s <= 1)],
  ['s', 'hand', 'Can you hold it in one hand?', 'hold hand small handheld', sz(s => s <= 2)],
  ['s', 'lift', 'Can one person pick it up?', 'lift carry pick heavy', sz(s => s <= 3)],
  ['s', 'person', 'Is it bigger than a person?', 'big bigger large tall human', sz(s => s >= 5)],
  ['s', 'car', 'Is it bigger than a car?', 'big bigger huge large', sz(s => s > 5)],
  ['s', 'house', 'Is it bigger than a house?', 'big bigger huge giant enormous', sz(s => s > 6)],
  // ---- looks & feel
  ['l', 'red', 'Is it usually red?', 'red color colour'],
  ['l', 'orange', 'Is it usually orange?', 'orange color colour'],
  ['l', 'yellow', 'Is it usually yellow?', 'yellow gold color colour'],
  ['l', 'green', 'Is it usually green?', 'green color colour'],
  ['l', 'blue', 'Is it usually blue?', 'blue color colour'],
  ['l', 'purple', 'Is it usually purple?', 'purple violet color colour'],
  ['l', 'pink', 'Is it usually pink?', 'pink color colour'],
  ['l', 'white', 'Is it usually white?', 'white color colour'],
  ['l', 'black', 'Is it usually black?', 'black dark color colour'],
  ['l', 'brown', 'Is it usually brown?', 'brown tan color colour'],
  ['l', 'gray', 'Is it usually gray or silver?', 'gray grey silver color colour'],
  ['l', 'colorful', 'Does it come in lots of colors?', 'colorful colourful rainbow colors colours multicolored'],
  ['l', 'round', 'Is it round?', 'round circle circular ball sphere shape'],
  ['l', 'soft', 'Is it soft?', 'soft squishy fluffy'],
  ['l', 'sharp', 'Is it sharp or pointy?', 'sharp pointy spiky point'],
  ['l', 'hot', 'Is it hot?', 'hot warm heat burn'],
  ['l', 'cold', 'Is it cold?', 'cold cool frozen freeze ice'],
  ['l', 'light', 'Does it give off light?', 'light bright glow shine lights'],
  ['l', 'noise', 'Does it make noise?', 'noise sound loud sounds noisy'],
  ['l', 'stripes', 'Does it have stripes?', 'stripes striped'],
  ['l', 'spots', 'Does it have spots?', 'spots spotted dots'],
  ['l', 'metal', 'Is it made of metal?', 'metal steel iron made material'],
  ['l', 'wood', 'Is it made of wood?', 'wood wooden made material'],
  ['l', 'plastic', 'Is it made of plastic?', 'plastic made material'],
  ['l', 'glass', 'Is it made of glass?', 'glass made material'],
  ['l', 'cloth', 'Is it made of cloth or fabric?', 'cloth fabric cotton made material'],
  ['l', 'paper', 'Is it made of paper?', 'paper made material'],
  ['l', 'rubber', 'Is it made of rubber?', 'rubber made material bouncy'],
  // ---- parts
  ['p', 'legs', 'Does it have legs?', 'legs leg walk'],
  ['p', 'legs4', 'Does it have four legs?', 'four 4 legs'],
  ['p', 'wheels', 'Does it have wheels?', 'wheels wheel tires'],
  ['p', 'screen', 'Does it have a screen?', 'screen display'],
  ['p', 'buttons', 'Does it have buttons or keys?', 'buttons button keys press'],
  ['p', 'handle', 'Does it have a handle?', 'handle hold'],
  ['p', 'opens', 'Does it open and close?', 'open close opens closes lid zipper'],
  ['p', 'engine', 'Does it have an engine?', 'engine motor gas fuel'],
  // ---- animals
  ['a', 'mammal', 'Is it a mammal?', 'mammal'],
  ['a', 'bird', 'Is it a bird?', 'bird birds'],
  ['a', 'fish', 'Is it a fish?', 'fish'],
  ['a', 'bug', 'Is it a bug or insect?', 'bug insect insects bugs creepy'],
  ['a', 'reptile', 'Is it a reptile or amphibian?', 'reptile amphibian lizard cold blooded'],
  ['a', 'pet', 'Is it a pet?', 'pet pets domestic'],
  ['a', 'wild', 'Is it a wild animal?', 'wild wilderness jungle forest'],
  ['a', 'fur', 'Does it have fur or hair?', 'fur furry hair hairy fluffy'],
  ['a', 'feathers', 'Does it have feathers?', 'feathers feathered'],
  ['a', 'scales', 'Does it have scales or a shell?', 'scales scaly shell'],
  ['a', 'tail', 'Does it have a tail?', 'tail'],
  ['a', 'fly', 'Can it fly?', 'fly flying flies wings air'],
  ['a', 'swim', 'Can it swim?', 'swim swims swimming'],
  ['a', 'eggs', 'Does it lay eggs?', 'eggs egg lay'],
  ['a', 'eatmeat', 'Does it eat meat?', 'meat carnivore hunt predator eats'],
  ['a', 'danger', 'Is it dangerous?', 'dangerous danger deadly bite hurt scary harm'],
  // ---- food
  ['f', 'fruit', 'Is it a fruit?', 'fruit fruits'],
  ['f', 'veg', 'Is it a vegetable?', 'vegetable veggie vegetables veggies'],
  ['f', 'drink', 'Is it a drink?', 'drink beverage liquid sip'],
  ['f', 'sweet', 'Is it sweet?', 'sweet sugar sugary candy'],
  ['f', 'salty', 'Is it salty?', 'salty salt savory'],
  ['f', 'dessert', 'Is it a dessert?', 'dessert treat'],
  ['f', 'breakfast', 'Do people have it for breakfast?', 'breakfast morning'],
  ['f', 'fastfood', 'Is it fast food?', 'fast food restaurant junk takeout'],
  ['f', 'cook', 'Does it have to be cooked?', 'cook cooked bake baked fried oven raw'],
  ['f', 'dough', 'Is it made with bread or dough?', 'bread dough flour bun pasta'],
  ['f', 'meat', 'Does it have meat in it?', 'meat beef chicken pork'],
  ['f', 'cheesy', 'Does it have cheese on it?', 'cheese cheesy'],
  ['f', 'fromanimal', 'Does it come from an animal?', 'animal milk dairy egg'],
  ['f', 'tree', 'Does it grow on a tree?', 'tree trees grow'],
  ['f', 'peel', 'Do you peel it?', 'peel skin'],
  // ---- what it's for
  ['u', 'ride', 'Can you ride in or on it?', 'ride drive riding'],
  ['u', 'sit', 'Can you sit on or in it?', 'sit seat'],
  ['u', 'passengers', 'Does it carry lots of people?', 'passengers people public'],
  ['u', 'eatwith', 'Do you use it to eat or drink?', 'utensil eat dishes eating'],
  ['u', 'cookwith', 'Is it used for cooking?', 'cook cooking appliance'],
  ['u', 'clean', 'Is it used for cleaning?', 'clean cleaning wash'],
  ['u', 'write', 'Do you write or draw with it?', 'write draw writing drawing'],
  ['u', 'sport', 'Is it used in a sport?', 'sport sports ball team'],
].map(([g, id, text, kw, f]) => ({ g, id, text, kw: (text + ' ' + kw).toLowerCase(), f: f || ((x) => (x.t[id] === 'y' ? 'y' : x.t[id] === 's' ? 's' : 'n')) }));
// a few questions combine tags
const byId = Object.fromEntries(Q.map(q => [q.id, q]));
byId.toy.f = any('toy', 'sport');
byId.eat.f = any('eat');
const GROUPS = [['g', 'Big picture'], ['s', 'Size'], ['w', 'Where'], ['l', 'Looks & feel'], ['p', 'Parts'], ['a', 'Animals'], ['f', 'Food'], ['u', 'What it’s for']];

window.FORE_DATA = { THINGS, Q, GROUPS, CAT };
})();
