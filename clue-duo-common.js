// Clue Duo: what an ordinary person thinks of first when they hear a common clue word.
// Each line: "word,other forms: Place, Place, Place…", best match first. Bots trust this over their big
// clue bank for these words, so "forest" means Maine/New Hampshire/Oregon (not Petrified Forest, Arizona).
window.DUO_COMMON = {
us: `
forest,forests,woods,trees,timber,lumber,logging,pine,pines: Maine, New Hampshire, Vermont, Oregon, Washington, West Virginia, Michigan, Minnesota, Wisconsin, Idaho, Montana, Alaska, Georgia, Alabama
syrup,maple,maples,pancake,pancakes,sap: Vermont, New Hampshire, Maine, New York, Wisconsin, Michigan, Massachusetts, Ohio, Pennsylvania, Connecticut
nascar,racing,racecar,stockcar,speedway,racetrack: North Carolina, Florida, Alabama, Indiana, Tennessee, Virginia, South Carolina, New Hampshire, Georgia, Texas, Michigan, Delaware
foliage,leaves,autumn,fall,leafpeeping: Vermont, New Hampshire, Maine, Massachusetts, New York, Connecticut
moose: Maine, Alaska, New Hampshire, Vermont, Minnesota, Montana, Wyoming
lobster,lobsters: Maine, Massachusetts, New Hampshire, Rhode Island, Connecticut
lighthouse,lighthouses: Maine, Michigan, Massachusetts, North Carolina, Rhode Island
granite,quarry: New Hampshire, Vermont, Georgia
primary,primaries: New Hampshire, Iowa
beach,beaches,sand,sunshine,sunny,tan: Florida, California, Hawaii, South Carolina, North Carolina, Texas, New Jersey, Delaware
surf,surfing,surfer,waves: Hawaii, California, Florida
snow,ski,skiing,snowboard,snowboarding,slopes: Colorado, Utah, Vermont, Alaska, Montana, Wyoming, Idaho, New Hampshire, Minnesota, Michigan, Maine
cold,freezing,winter,blizzard,ice: Alaska, Minnesota, North Dakota, Maine, Wisconsin, Michigan, Montana, Vermont
mountain,mountains,peak,peaks,hiking: Colorado, Montana, Wyoming, Utah, Washington, Alaska, Idaho, West Virginia, Tennessee, North Carolina, New Hampshire
desert,deserts,sand,dunes,cactus,cacti,dry,heat: Arizona, Nevada, New Mexico, Utah, California, Texas
canyon,canyons: Arizona, Utah, Colorado
corn,cornfield,cornfields,maize: Iowa, Nebraska, Illinois, Indiana, Kansas, Minnesota, Ohio
wheat,grain,breadbasket: Kansas, North Dakota, Montana, Oklahoma, Nebraska, Washington
farm,farms,farming,farmer,tractor,barn,crops: Iowa, Nebraska, Kansas, Wisconsin, Indiana, Illinois
cheese,dairy,milk,cows,cheddar: Wisconsin, Vermont, California, New York, Idaho, Minnesota
potato,potatoes,spud,spuds,fries: Idaho, Maine, Washington, North Dakota, Wisconsin
oil,petroleum,drilling,fracking,refinery: Texas, Alaska, Oklahoma, North Dakota, Louisiana, New Mexico, Wyoming
cowboy,cowboys,rodeo,ranch,ranches,cattle,cowgirl,lasso,boots: Texas, Wyoming, Oklahoma, Montana, Colorado, Nebraska
casino,casinos,gambling,vegas,poker,slots,jackpot: Nevada, New Jersey, Mississippi, Louisiana
peach,peaches: Georgia, South Carolina, California
orange,oranges,citrus,juice,lemon: Florida, California, Arizona, Texas
apple,apples,orchard: Washington, New York, Michigan, Pennsylvania
cherry,cherries: Michigan, Washington, Oregon, Utah
wine,winery,vineyard,vineyards,grapes: California, Oregon, Washington, New York
bourbon,whiskey,whisky,distillery: Kentucky, Tennessee
horse,horses,derby,thoroughbred,jockey: Kentucky, Virginia, Florida, Wyoming
bbq,barbecue,brisket,ribs: Texas, Tennessee, Missouri, North Carolina, Kansas
country,honkytonk,banjo,twang: Tennessee, Texas, Kentucky, Oklahoma
jazz,mardi,gras,cajun,creole,gumbo,jambalaya,bayou,bayous,crawfish,voodoo: Louisiana, Mississippi
blues: Mississippi, Tennessee, Illinois, Louisiana
hollywood,movies,movie,film,celebrities,actors,oscars: California, New York, Georgia
tech,silicon,computers,startups,software: California, Washington, Texas, Massachusetts
space,nasa,rocket,rockets,astronaut,launch: Florida, Texas, Alabama, California
volcano,volcanoes,lava,luau,aloha,hula,pineapple,tropical: Hawaii, Washington, Alaska, Oregon
hurricane,hurricanes: Florida, Louisiana, Texas, North Carolina, South Carolina
tornado,tornadoes,twister: Kansas, Oklahoma, Texas, Nebraska, Missouri
earthquake,earthquakes: California, Alaska
lakes,lake: Minnesota, Michigan, Wisconsin, Utah, New York, Florida
alligator,alligators,gator,gators,swamp,swamps,everglades: Florida, Louisiana, Georgia
cotton,plantation: Mississippi, Alabama, Georgia, Texas, South Carolina
tobacco: Kentucky, North Carolina, Virginia
coal,mining,miners: West Virginia, Kentucky, Wyoming, Pennsylvania
gold,rush: California, Alaska, Nevada, Colorado
silver: Nevada
steel: Pennsylvania, Ohio, Indiana
cars,auto,automobile,motor,motown: Michigan, Ohio, Tennessee
football: Texas, Alabama, Ohio, Pennsylvania, Florida
basketball,hoops: Indiana, Kentucky, North Carolina, Kansas
hockey: Minnesota, Michigan, Massachusetts
baseball: New York, Missouri, Massachusetts, California
harvard,ivy,colleges,university: Massachusetts, Connecticut, New York, New Jersey, Rhode Island, Pennsylvania
pilgrims,pilgrim,mayflower,thanksgiving,plymouth: Massachusetts
revolution,revolutionary,colonial,colonies,minutemen,teaparty: Massachusetts, Pennsylvania, Virginia
civil,confederate,battlefield,gettysburg: Virginia, Pennsylvania, Georgia, South Carolina
liberty,statue,broadway,skyscrapers,subway,bagel,bagels,yankees: New York, Pennsylvania, New Jersey
cheesesteak,amish,quaker,quakers,liberty bell: Pennsylvania, Ohio
pizza: New York, Illinois, Connecticut
glacier,glaciers,tundra,igloo,eskimo,aurora,salmon,bears,grizzly,bear: Alaska, Montana, Wyoming, Washington
rain,rainy,coffee,grunge: Washington, Oregon, Hawaii
geyser,geysers,yellowstone,bison,buffalo: Wyoming, Montana, Idaho, South Dakota
presidents,rushmore,badlands: South Dakota
arch,arches: Missouri, Utah
crab,crabs,oysters,chesapeake: Maryland, Virginia, Alaska, Louisiana
blueberries,blueberry: Maine, Michigan, New Jersey
cranberry,cranberries,bog: Massachusetts, Wisconsin, New Jersey
peanut,peanuts: Georgia, Alabama, Texas, Virginia
pecan,pecans: Georgia, Texas, New Mexico
chili,chile,hatch,pueblo,adobe,ufo,aliens,alien,roswell: New Mexico, Nevada, Arizona
mormon,mormons,salt: Utah
islands,island: Hawaii, Rhode Island, Alaska, Florida, Michigan, Massachusetts
ocean,coast,coastal,boats,sailing,seafood: Florida, California, Maine, Massachusetts, Hawaii, Washington, Rhode Island
fishing,fish: Alaska, Minnesota, Florida, Louisiana, Maine, Wisconsin
hunting,deer: Wisconsin, Pennsylvania, Michigan, Texas, Montana
tea,sweettea,grits,biscuits,southern,hospitality: Georgia, South Carolina, Alabama, Mississippi, Tennessee
elvis,graceland,dollywood,smoky: Tennessee
disney,disneyworld,mickey,theme,orlando,retirees,retirement: Florida, California
capital,government,congress,senate,politics: Virginia, Maryland
`,
world: `
forest,forests,woods,trees,timber,lumber: Finland, Sweden, Russia, Canada, Brazil, Norway, Germany, Austria, Estonia
rainforest,jungle,jungles: Brazil, Indonesia, Peru, Colombia, Costa Rica, Malaysia
syrup,maple,maples,pancake,pancakes,moose,hockey,mountie,mounties,poutine,beaver: Canada, Sweden, Finland, Russia
snow,cold,freezing,winter,ice,frozen,arctic: Russia, Canada, Finland, Norway, Iceland, Sweden
ski,skiing,slopes: Switzerland, Austria, France, Canada, Norway, Italy
desert,deserts,sand,dunes,camel,camels,oasis: Egypt, Saudi Arabia, Morocco, United Arab Emirates, Jordan, Mongolia, Algeria
beach,beaches,tropical,paradise,resort: Thailand, Mexico, Brazil, Australia, Indonesia, Philippines, Jamaica, Greece, Cuba, Dominican Republic
mountains,mountain,peaks,hiking: Nepal, Switzerland, Austria, Peru, Chile, Norway, Italy
volcano,volcanoes,lava,geyser,geysers: Iceland, Indonesia, Japan, Italy, Philippines, Chile, New Zealand
island,islands: Japan, Indonesia, Philippines, Iceland, New Zealand, Greece, Cuba, Jamaica, United Kingdom, Ireland, Madagascar, Sri Lanka
rice,paddies: China, Japan, Thailand, Vietnam, India, Indonesia, Philippines, South Korea
tea: China, India, United Kingdom, Japan, Sri Lanka, Turkey, Morocco
coffee: Brazil, Colombia, Ethiopia, Vietnam, Italy, Costa Rica, Kenya
chocolate,cocoa: Switzerland, Belgium, Ghana
cheese: France, Switzerland, Netherlands, Italy, Greece
wine,vineyard,vineyards: France, Italy, Spain, Portugal, Argentina, Chile, Australia, Greece
beer,oktoberfest,pretzel,pretzels,sausage,bratwurst: Germany, Belgium, Ireland, Czech Republic
vodka: Russia, Poland, Ukraine, Finland, Sweden
pasta,spaghetti,pizza,gelato,gondola,colosseum,rome,roman,romans: Italy
sushi,ramen,samurai,ninja,anime,manga,sumo,geisha,tokyo: Japan
tacos,taco,burrito,burritos,sombrero,mariachi,tequila,salsa,aztec,aztecs,enchilada,quesadilla,nachos,guacamole,pinata: Mexico, Spain
cartel,cartels,narco,narcos,cocaine: Mexico, Colombia
curry,spices,spice,yoga,taj,bollywood,cricket,saris,sari: India, Sri Lanka, Pakistan, Bangladesh, United Kingdom, Thailand
kangaroo,kangaroos,koala,koalas,outback,boomerang,reef,platypus: Australia, New Zealand
kiwi,kiwis,hobbit,hobbits,maori,rugby,haka: New Zealand, Australia, South Africa, Ireland, Wales, United Kingdom
panda,pandas,wall,dynasty,dragon,dragons,dumplings: China
lion,lions,safari,savanna,giraffe,giraffes,zebra,zebras,elephant,elephants: Kenya, Tanzania, South Africa, Botswana, India, Thailand
tiger,tigers: India, Bangladesh, Russia, China
penguin,penguins: Argentina, Chile, South Africa, New Zealand, Australia
bear,bears: Russia, Canada, Finland
soccer,football: Brazil, Argentina, Spain, Germany, England, Italy, United Kingdom, France, Portugal
baseball: United States, Japan, Cuba, Dominican Republic, South Korea
viking,vikings,fjord,fjords,sauna,saunas: Norway, Sweden, Denmark, Iceland, Finland
pharaoh,pharaohs,pyramid,pyramids,sphinx,mummy,mummies,nile: Egypt, Mexico, Sudan
castle,castles: Germany, United Kingdom, Ireland, France, Scotland
kilt,kilts,bagpipes,haggis,loch: United Kingdom, Ireland
tulip,tulips,windmill,windmills,clogs,canals,bikes,bicycles: Netherlands, Belgium, Denmark
flamenco,bullfight,bullfighting,paella,siesta,tapas: Spain, Mexico
tango,gaucho,gauchos,steak: Argentina, Uruguay, Brazil
samba,carnival,amazon,favela: Brazil, Trinidad and Tobago
oil,petroleum,desert: Saudi Arabia, United Arab Emirates, Kuwait, Qatar, Iran, Iraq, Russia, Venezuela, Nigeria
diamonds,diamond: South Africa, Botswana, Russia, Belgium
cars,automobiles,autobahn: Germany, Japan, Italy, South Korea, United States
kpop,kimchi,seoul: South Korea
pho,motorbikes: Vietnam
temples,temple,buddha,buddhist,monks: Thailand, Cambodia, Japan, India, Myanmar, Nepal, China
eiffel,baguette,croissant,croissants,beret,louvre,paris: France, Belgium, Canada
queen,king,royal,royals,monarchy,tea,crown,london,bigben: United Kingdom, Netherlands, Spain, Sweden, Norway, Denmark, Thailand
leprechaun,leprechauns,shamrock,clover,patrick,guinness,potato,potatoes: Ireland, Peru, United Kingdom
olives,olive,feta,ruins,olympics,mythology,gods: Greece, Italy, Spain, Turkey
kebab,kebabs,bazaar,carpets,carpet,mosque,mosques: Turkey, Iran, Morocco, Egypt
hot,heat,sunny: Egypt, India, Saudi Arabia, Australia, Mexico, Thailand
cigars,cigar,classic,communist,castro: Cuba, Dominican Republic
reggae,rastafarian,bobsled: Jamaica
llama,llamas,alpaca,alpacas,machu,inca,incas: Peru, Bolivia, Chile, Ecuador
`
};
