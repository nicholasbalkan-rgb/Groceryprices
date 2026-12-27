// Foods the meal planner can price, and how to read a recipe line as one of them. Amounts are kept in grams.
// key | name | store search | grams in a cup | grams in one | words in a recipe line | words a product must have | words it must not have | tags
// The first line whose recipe words match wins, so "chicken broth" stands before "chicken".
const table=`
broth-chicken|Chicken broth|chicken broth|240||(?:chicken|turkey) (?:or \\w+ )?(?:broth|stock)|broth|bone|
broth-beef|Beef broth|beef broth|240||beef (?:broth|stock|consomm)|broth|bone|
broth-veg|Vegetable broth|vegetable broth|240||(?:vegetable|veggie) (?:broth|stock)|broth|bone|
broth-chicken|Chicken broth|chicken broth|240||\\b(?:broth|stock)\\b|broth|bone|
bouillon|Bouillon|bouillon cubes||10|bouillon|bouillon|gravy|
soup-mushroom|Cream of mushroom soup|cream of mushroom soup|245|298|cream of (?:mushroom|celery)|mushroom|cup of|
soup-chicken|Cream of chicken soup|cream of chicken soup|245|298|cream of chicken|chicken|noodle|
soup-tomato|Tomato soup|tomato soup|245|284|tomato soup|tomato soup|basil|
onion-soup|Onion soup mix|onion soup mix||28|onion soup mix|onion soup||
gravy|Beef gravy mix|gravy mix||25|gravy|gravy|poutine|
taco-mix|Taco seasoning|taco seasoning mix|130|35|(?:taco|fajita|chili) (?:seasoning|mix)|season|shell|
ranch-mix|Ranch seasoning|ranch seasoning mix||28|ranch (?:seasoning|dressing mix|dip mix|packet|mix)|ranch|chip|
ranch|Ranch dressing|ranch dressing|240||ranch|ranch dressing|mix|
italian-dressing|Italian dressing|italian dressing|240||italian (?:salad )?dressing|dressing|mix|
garlic-salt|Garlic salt|garlic salt|290||garlic salt|garlic salt||
garlic-powder|Garlic powder|garlic powder|150||(?:garlic powder|granulated garlic)|garlic powder||
onion-powder|Onion powder|onion powder|115||(?:onion powder|granulated onion)|onion powder||
red-flakes|Chili flakes|crushed chili flakes|85||(?:red pepper|chil[ei]|chilli) flakes|flake||
chili-powder|Chili powder|chili powder|128||chil[ei] powder|chil[li]*i? powder|kashmiri|
italian-season|Italian seasoning|italian seasoning|48||(?:italian (?:seasoning|herb)|poultry seasoning|herbes de provence|dried herbs|italian spice)|italian||
cajun|Cajun seasoning|cajun seasoning|120||(?:cajun|creole|old bay|blackened)|cajun|shrimp|
steak-spice|Seasoning salt|seasoning salt|200||(?:seasoned salt|seasoning salt|steak spice|montreal|seasoning blend|adobo seasoning|rotisserie seasoning)|salt||
oregano|Dried oregano|dried oregano|48||oregano|oregano|fresh|
basil|Fresh basil|fresh basil|24|28|fresh (?:\\w+ )?basil|basil|dried;pesto;thai|
basil-dry|Dried basil|dried basil|34||basil|basil|fresh;pesto|
thyme-fresh|Fresh thyme|fresh thyme|38|21|(?:fresh (?:\\w+ )?thyme|sprigs? (?:fresh )?(?:of )?thyme|thyme sprigs?)|thyme|dried;ground|
thyme|Dried thyme|dried thyme|52||thyme|thyme|fresh|
rosemary-fresh|Fresh rosemary|fresh rosemary|28|21|(?:fresh (?:\\w+ )?rosemary|sprigs? (?:fresh )?(?:of )?rosemary|rosemary sprigs?)|rosemary|dried;bread;crack|
rosemary|Dried rosemary|dried rosemary|53||rosemary|rosemary|fresh;bread;crack|
parsley-dry|Dried parsley|dried parsley|24||(?:dried|dry) parsley|parsley||
parsley|Fresh parsley|parsley|60|60|parsley|parsley|dried;flake;root;potato;garlic|
cilantro|Cilantro|cilantro|24|60|(?:cilantro|coriander leaves)|cilantro|sauce;rice;hummus|
dill|Fresh dill|fresh dill|24|28|dill(?! pickle)|dill|pickle;dip;weed|
mint|Fresh mint|fresh mint|24|28|mint|mint|tea;gum;candy|
sage|Sage|sage|40|21|sage\\b|sage|sausage|
bay|Bay leaves|bay leaves||.25|bay lea(?:f|ves)|bay lea||
paprika|Paprika|paprika|109||paprika|paprika|chip|
cumin|Ground cumin|ground cumin|96||cumin|cumin|seed|
coriander|Ground coriander|ground coriander|80||coriander|coriander|seed;fresh|
turmeric|Turmeric|turmeric|150||turmeric|turmeric|root;tea|
curry-paste|Curry paste|curry paste|240||curry paste|paste||
curry|Curry powder|curry powder|100||(?:curry powder|garam masala)|curry powder||
cinnamon|Cinnamon|ground cinnamon|125||cinnamon|cinnamon|roll;bun;bread;cereal;stick|
nutmeg|Nutmeg|ground nutmeg|110||(?:nutmeg|allspice|ground cloves|cloves? ground)|nutmeg||
cayenne|Cayenne pepper|cayenne pepper|85||cayenne|cayenne|sauce|
pepper|Black pepper|black pepper|110||(?:^(?:\\w+ )?pepper$|spoons? pepper|(?:black|ground|white|cracked) pepper|peppercorn|^pepper$|(?:and|&) pepper)|black pepper|sauce;chip|
baking-powder|Baking powder|baking powder|210||baking powder|baking powder||
baking-soda|Baking soda|baking soda|230||baking soda|baking soda|toothpaste|
yeast|Yeast|active dry yeast|150|7|yeast|yeast|nutritional|
cornstarch|Corn starch|corn starch|128||(?:corn ?starch|arrowroot)|corn ?starch||
sesame-oil|Sesame oil|sesame oil|218||(?:sesame oil|toasted sesame oil)|sesame oil||
sesame|Sesame seeds|sesame seeds|144||sesame seed|sesame seed|bun;crack;bread|
olive-oil|Olive oil|olive oil|216||olive oil|olive oil|margarine;tuna;spray;taralli;cracker|
oil|Vegetable oil|vegetable oil|218||\\b(?:vegetable|canola|cooking|neutral|avocado|peanut|grapeseed)?\\s*oil\\b(?!-packed)|oil|spray;tuna;fish|
cooking-spray|Cooking spray|cooking spray||1|(?:cooking|nonstick|non-stick) spray|spray||
balsamic|Balsamic vinegar|balsamic vinegar|255||balsamic|balsamic vinegar|glaze|
rice-vinegar|Rice vinegar|rice vinegar|239||rice (?:wine )?vinegar|rice vinegar||
vinegar|White vinegar|white vinegar|239||vinegar|vinegar|chip;clean;balsamic;rice|
soy|Soy sauce|soy sauce|255||(?:soy sauce|tamari|coconut aminos)|soy sauce||
miso|Miso paste|miso paste|275||miso|miso|soup;ramen|
tahini|Tahini|tahini|240||tahini|tahini|hummus;vina;dress|
seeds|Sunflower seeds|sunflower seeds|140||(?:hemp|sunflower|pumpkin|chia|flax ?\\w*) ?seeds?|sunflower|bread;crack|
seeds|Sunflower seeds|sunflower seeds|140||(?:pepitas|flaxseed|ground flax)|sunflower|bread;crack|
artichoke|Artichoke hearts|artichoke hearts|168|398|artichoke|artichoke|dip;pizza|
sauerkraut|Sauerkraut|sauerkraut|142||sauerkraut|sauerkraut||
wrappers|Wonton wrappers|wonton wrappers||8|(?:wonton|dumpling|gyoza|egg roll) wrapper|wrapper||
chili-sauce|Chili sauce|chili sauce|270||chil[ei] sauce|chil|paste;oil|
fennel|Fennel|fennel bulb|87|300|fennel(?! seed)|fennel|seed;tea|
parsnip|Parsnips|parsnips|133|130|parsnip|parsnip|chip|
radish|Radishes|radishes|116|20|radish|radish|horse;pickled|
veg-juice|Vegetable juice|vegetable cocktail juice|243||vegetable juice|vegetable|berry;fruit|
fish-sauce|Fish sauce|fish sauce|288||fish sauce|fish sauce||
oyster-sauce|Oyster sauce|oyster sauce|288||oyster sauce|oyster||
hoisin|Hoisin sauce|hoisin sauce|288||hoisin|hoisin||
worcestershire|Worcestershire sauce|worcestershire sauce|275||worcestershire|worcester||
hot-sauce|Hot sauce|hot sauce|240||(?:hot sauce|wing sauce|adobo sauce|tabasco|sriracha|buffalo sauce|frank)|sauce|wing;sardine;soup;hot pot;pasta;tuna;pork|
bbq|BBQ sauce|bbq sauce|280||(?:bbq|barbecue|barbeque) sauce|sauce|chip|
teriyaki|Teriyaki sauce|teriyaki sauce|280||teriyaki sauce|teriyaki||
enchilada|Enchilada sauce|enchilada sauce|245|400|enchilada sauce|enchilada|kit;frozen|
salsa|Salsa|salsa|250|430|(?:salsa|picante)|salsa|chip;verde|
pesto|Pesto|basil pesto|240||pesto|pesto|pasta;pizza|
marinara|Pasta sauce|pasta sauce|250|640|(?:marinara|spaghetti sauce|pasta sauce|pizza sauce|alfredo)|sauce|alfredo;pizza|
tomato-paste|Tomato paste|tomato paste|262|156|tomato paste|tomato paste||
tomato-sauce|Tomato sauce|tomato sauce|245|398|tomato (?:sauce|puree|passata)|tomato|pasta;soup;ketchup|
tomatoes-crushed|Crushed tomatoes|crushed tomatoes|242|796|(?:crushed|pureed) tomato|crushed||
tomatoes-can|Canned diced tomatoes|canned diced tomatoes|240|796|(?:(?:canned|petite|diced|whole|stewed|fire[- ]roasted|rotel|peeled|plum) (?:\\w+ ){0,3}tomato|cans?\\b[^,]*tomato|tomatoes? (?:with|and) (?:green )?chil|rotel)|tomato|soup;paste;sauce|
tomatoes-sun|Sun-dried tomatoes|sundried tomatoes|110||sun[- ]?dried tomato|sun|pesto|
tomatoes-cherry|Cherry tomatoes|grape tomatoes|149|17|(?:cherry|grape) tomato|tomato|can;soup;sauce|
tomato|Tomatoes|tomatoes|180|123|tomato|tomato|can;soup;sauce;paste;juice;ketchup;dried;diced;crushed;grape;cherry|
ketchup|Ketchup|ketchup|240||ketchup|ketchup|chip;pickle|
mayo|Mayonnaise|mayonnaise|220||mayo|mayo|fish;tuna|
dijon|Dijon mustard|dijon mustard|250||(?:dijon|grainy mustard|whole grain mustard)|dijon||
mustard-dry|Dry mustard|dry mustard powder|100||(?:dry|ground) mustard|mustard|prepared|
mustard|Yellow mustard|yellow mustard|250||mustard|mustard|dry;powder;seed|
horseradish|Horseradish|horseradish|240||horseradish|horseradish||
honey|Honey|honey|340||honey(?!-)|honey|cereal;mustard;garlic;nut;ham;oats;bean;bar;hawthorn;yog;cracker;dress;dill;pepper;cheese;sauce;tea|
maple|Maple syrup|maple syrup|315||maple syrup|maple syrup||
brown-sugar|Brown sugar|brown sugar|213||brown sugar|brown sugar|cereal;oat|
sugar|White sugar|white sugar|200||sugar(?! snap)|sugar|brown;icing;snap;cane juice;coconut|
peanut-butter|Peanut butter|peanut butter|258||peanut butter|peanut butter|cup;cookie;bar|
peanuts|Peanuts|peanuts|146||peanut|peanut|butter;bar|
cashews|Cashews|cashews|137||cashew|cashew|milk;bar;butter|
almonds|Almonds|almonds|110||almond|almond|milk;bar;butter;flour;dessert|
walnuts|Walnuts|walnuts|110||(?:walnut|pecan|pine nut)|walnut|bread;bar|
panko|Bread crumbs|bread crumbs|100||(?:panko|bread ?crumbs?|stuffing cubes)|crumb||
stuffing|Stuffing mix|stuffing mix||120|stuffing mix|stuffing||
crackers|Crackers|saltine crackers|60|3|(?:cracker|ritz)|cracker|goldfish;shrimp;rice|
flour|All-purpose flour|all purpose flour|125||flour(?! tortilla)|flour|almond;coconut;rice;tortilla|
cornmeal|Cornmeal|cornmeal|150||(?:cornmeal|polenta|corn ?bread mix|corn muffin mix)|corn ?meal||
biscuits|Biscuit dough|crescent rolls||340|(?:biscuit|crescent roll|crescent dough)|biscuit;pillsbury;crescent|dog;cookie|
baking-mix|Pancake and baking mix|bisquick|120||(?:bisquick|baking mix|pancake mix)|bisquick;pancake|syrup|
pie-crust|Pie crust|frozen pie shells||225|pie (?:crust|pastry|dough|shell)|pie|filling|
puff-pastry|Puff pastry|puff pastry||225|(?:puff pastry|phyllo|filo)|pastry||
pizza-dough|Pizza dough|pizza dough||600|pizza (?:dough|crust)|pizza dough||
tortilla-chips|Tortilla chips|tortilla chips|30||(?:tortilla chips|nacho|doritos|corn chips|fritos)|tortilla|kit|
tortillas-corn|Corn tortillas|corn tortillas||26|corn tortilla|corn tortilla|chip|
tortillas|Flour tortillas|flour tortillas||48|(?:tortilla|\\bwraps?\\b)|tortilla|chip;corn|
taco-shells|Taco shells|taco shells||12|(?:taco|tostada) shell|shell|kit|
buns|Hamburger buns|hamburger buns||57|(?:\\bbuns?\\b|hoagie|sub rolls|kaiser|dinner rolls|\\brolls\\b)|bun|cinnamon;hot dog|
pita|Pita bread|pita bread||60|(?:pita|naan|flatbread)|pita|chip|
baguette|Baguette|baguette||300|(?:baguette|french (?:bread|loaf)|ciabatta|italian bread|crusty bread|sourdough|texas toast|garlic bread)|baguette;french bread|garlic;chip|
bread|White bread|white bread|40|30|\\b(?:bread|toast)\\b|bread|crumb;pudding;garlic|
shells-jumbo|Jumbo pasta shells|jumbo pasta shells||8|(?:jumbo (?:pasta )?shells|cannelloni|manicotti)|shell;cannelloni;manicotti|taco;tortilla|
lasagna|Lasagna noodles|lasagna noodles||22|lasagna (?:noodle|sheet)|lasagn|frozen;beef;meat;cheese|
egg-noodles|Egg noodles|broad egg noodles|45|375|egg noodle|egg noodle|soup|
rice-noodles|Rice noodles|rice noodles||250|(?:rice (?:stick )?noodle|vermicelli|rice stick)|rice|soup;cup;bowl|
ramen|Ramen noodles|ramen noodles||85|(?:ramen|udon|soba|instant noodle|chow mein|lo mein)|noodle|cup;bowl|
tortellini|Tortellini|cheese tortellini|110|350|(?:tortellini|ravioli)|tortellini||
gnocchi|Gnocchi|potato gnocchi||500|gnocchi|gnocchi||
orzo|Orzo|orzo pasta|200||(?:orzo|couscous|ditalini)|orzo||
macaroni|Macaroni|macaroni|115||(?:macaroni|elbow)|macaroni|cheese;salad;dinner|
pasta|Pasta|spaghetti|100||(?:pasta|spaghetti(?! squash)|penne|rigatoni|rotini|fettuc|linguin|fusilli|shells|ziti|farfalle|bow ?tie|noodles|angel hair|bucatini|cavatappi|orecchiette)|spaghetti|sauce;squash;meatball;kraft;zoodle;marinara;cup;canned|
rice-brown|Brown rice|brown rice|190||(?:brown rice|wild rice)|brown rice|cake;cracker;noodle;ready;flour;syrup|
rice|Long grain rice|long grain white rice|185||\\brice\\b(?! noodle| vinegar| wine)|rice|cake;cracker;noodle;cooked;ready;brown;flour;krisp;wild|
quinoa|Quinoa|quinoa|170||(?:quinoa|farro|bulgur)|quinoa|bar;chip;vegetable|
barley|Barley|pot barley|184||barley|barley|soup|
oats|Rolled oats|rolled oats|90||\\boats?\\b|oat|bar;milk;cookie|
lentils|Lentils|lentils|192||lentil|lentil|soup;chip;pasta|
green-beans|Green beans|green beans|110|398|green beans?|green bean|coffee;fried;snack|
black-beans|Black beans|canned black beans|172|255|black beans?|black bean|sauce;dry;chip;soup;noodle|
chickpeas|Chickpeas|canned chickpeas|164|255|(?:chickpea|garbanzo)|chick ?pea|dry;flour;pasta;snack;roasted|
refried|Refried beans|refried beans|238|398|refried|refried||
baked-beans|Baked beans|baked beans|254|398|(?:baked beans|pork and beans|chili beans)|bean||
white-beans|White beans|cannellini beans|179|255|(?:cannellini|white beans|navy beans|great northern|butter beans)|bean;kidney|dry;green|
kidney-beans|Kidney beans|canned kidney beans|177|255|(?:kidney bean|pinto bean|mixed beans|\\bbeans\\b(?! sprout))|bean|dry;green;baked;coffee;sprout|
edamame|Edamame|frozen edamame|155||edamame|edamame|snack|
green-chiles|Green chilies|canned green chilies|240|127|green chil|chil|thai;salsa|
chipotle|Chipotle peppers|chipotle peppers in adobo|240|10|chipotle|chipotle|mayo;sauce;powder|
olives|Olives|canned olives|135|4|olives?\\b|olive|oil;bread|
capers|Capers|capers|135||capers?\\b|caper||
pickles|Dill pickles|dill pickles|143|65|(?:pickle|relish)|pickle|chip|
coconut-milk|Coconut milk|coconut milk|240|400|coconut (?:milk|cream)|coconut milk|beverage;chocolate|
evaporated|Evaporated milk|evaporated milk|252|354|evaporated milk|evaporated||
condensed|Condensed milk|condensed milk|306|300|condensed milk|condensed||
buttermilk|Buttermilk|buttermilk|245||buttermilk|buttermilk|pancake;chicken|
sour-cream|Sour cream|sour cream|230||sour cream|sour cream|chip;dip;onion|
cream-cheese|Cream cheese|cream cheese|232|250|cream cheese|cream cheese|bagel;cake;icing|
half-half|Half and half|half and half cream|242||(?:half[- ]and[- ]half|half ?& ?half|light cream|table cream|10% cream)|half|coffee;sweet|
cream|Whipping cream|whipping cream|240||(?:(?:heavy|whipping|double) (?:whipping )?cream|\\bcream\\b)|whipping;35%|aerosol;canned;topping;strawberr|
milk|Milk|2% milk|245||\\bmilk\\b|milk|chocolate;condensed;evaporated;coconut;almond;powder|
yogurt|Plain yogurt|plain yogurt|245||yogh?urt|yog|vanilla;drink;strawberr;cereal|
butter|Butter|butter|227|113|butter(?!nut| lettuce)|butter|peanut;margarine;almond;cookie;garlic;plant|
parmesan|Parmesan|parmesan cheese|100||(?:parmesan|parmigiano|pecorino|romano cheese|asiago)|parm|chip;sauce;bread;dressing|
mozzarella-fresh|Fresh mozzarella|bocconcini|150|28|(?:fresh mozzarella|bocconcini|burrata)|bocconcini;fresh mozz||
mozzarella|Mozzarella|shredded mozzarella cheese|113|28|(?:mozzarella|provolone|italian (?:blend )?cheese)|mozz|stick;string;pizza|
feta|Feta|feta cheese|150||feta|feta|salad|
ricotta|Ricotta|ricotta cheese|246||(?:ricotta|cottage cheese)|ricotta;cottage||
goat-cheese|Goat cheese|goat cheese|115||goat cheese|goat||
swiss|Swiss cheese|swiss cheese|108|21|(?:swiss|gruy|emmental|gouda|havarti|fontina)|swiss|chard;roll|
velveeta|Processed cheese|processed cheese slices|130|21|(?:velveeta|american cheese|cheese slices|processed cheese)|slice;velveeta||
cheddar|Cheddar|cheddar cheese|113|21|(?:cheddar|monterey|colby|tex[- ]mex cheese|mexican (?:\\w+ )?cheese|pepper ?jack|jack cheese|shredded cheese|\\bcheese\\b)|cheddar|chip;cracker;popcorn;soup;sauce;macaroni|
egg|Eggs|large eggs|243|50|\\beggs?\\b(?! ?plant| noodle| roll)|egg|white;boiled;liquid;chocolate|
bacon|Bacon|bacon|224|28|(?:bacon|pancetta|prosciutto)|bacon|bits;turkey;chip;dog|meat pork
ham|Ham|cooked ham|140|28|\\bham\\b|ham|burger;turkey|meat pork
sausage-smoked|Smoked sausage|smoked sausage||85|(?:smoked sausage|kielbasa|andouille|chorizo|sausage rounds|hot ?dog|wieners)|sausage;kielbasa|dog treat|meat pork
sausage|Italian sausage|italian sausage||100|(?:sausage|bratwurst)|sausage|breakfast;smoked;roll|meat pork
pepperoni|Pepperoni|pepperoni||2|(?:pepperoni|salami)|pepperoni|pizza;stick|meat pork
meatballs|Meatballs|frozen meatballs||20|meatballs?\\b|meatball|vegan;plant;soup|meat beef
ground-chicken|Ground chicken|ground chicken|||ground (?:chicken|turkey)|ground|spice|meat chicken
chicken-ground-turkey|Ground turkey|ground turkey|||lean turkey|ground turkey||meat chicken
ground-pork|Ground pork|ground pork|||ground pork|ground pork||meat pork
beef-ground|Ground beef|lean ground beef|225||(?:ground (?:\\w+ )?(?:beef|chuck|sirloin)|hamburger(?! bun)|lean beef|minced beef)|ground beef|burger;patt;halal|meat beef
beef-stew|Stewing beef|stewing beef|||(?:stew(?:ing)? (?:beef|meat)|beef stew)|stew|canned;seasoning;soup|meat beef
beef-roast|Beef roast|beef roast||1360|(?:(?:chuck|rump|round|blade|pot|beef) roast|brisket|beef chuck|roast beef|corned beef|short ribs?)|roast|deli;sandwich;gravy|meat beef
steak|Beef steak|sirloin steak||225|(?:steak|sirloin|beef (?:strips|tenderloin)|\\bbeef\\b)|steak|spice;sauce;frozen;cube|meat beef
chicken-cooked|Cooked chicken|rotisserie chicken|140|900|(?:rotisserie|(?:cooked|shredded|leftover) (?:\\w+ ){0,2}(?:chicken|turkey)|(?:chicken|turkey)[^,]*,? (?:cooked|shredded)|leftover turkey)|chicken|salad;soup;seasoning|meat chicken
chicken-thigh|Chicken thighs|chicken thighs||115|chicken thigh|thigh|breaded|meat chicken
chicken-wing|Chicken wings|chicken wings||90|(?:chicken wing|wingettes|drumettes|\\bwings\\b)|wing|sauce;breaded|meat chicken
chicken-leg|Chicken drumsticks|chicken drumsticks||110|(?:drumstick|chicken leg|bone-in chicken|chicken pieces)|drum;leg|breaded|meat chicken
chicken-whole|Whole chicken|whole chicken||1600|(?:whole (?:\\w+ )?chicken|roasting chicken|\\d chicken$)|whole|wing;leg;seasoning;canned|meat chicken
chicken-breast|Chicken breast|boneless skinless chicken breast|140|225|chicken|breast|breaded;stuffed;strip;deli;seasoned;cooked;kabob;kebab|meat chicken
pork-chop|Pork chops|pork chops||200|pork chop|chop|breaded|meat pork
pork-tender|Pork tenderloin|pork tenderloin||450|pork tenderloin|tenderloin|stuffed|meat pork
pork-roast|Pork shoulder|pork shoulder||1600|(?:pork|carnitas)|pork|ground;chop;sausage;rind;bun|meat pork
lamb|Ground lamb|ground lamb|||lamb|lamb|leg;rack|meat lamb
salmon|Salmon|salmon fillet||170|salmon|salmon|canned;smoked;burger|fish
shrimp|Shrimp|shrimp||12|(?:shrimp|prawn)|shrimp|chip;ring;tempura;breaded;wonton;skewer;paste;sauce;dumpling;soup|fish
tuna|Canned tuna|canned tuna||120|tuna|tuna|steak;salad;kit|fish
fish|White fish fillets|frozen tilapia fillets||140|(?:tilapia|\\bcod\\b|haddock|halibut|white fish|basa|fish fillet|snapper)|tilapia||fish
crab|Imitation crab|imitation crab||85|(?:crab|scallop|lobster|clam|mussel)|crab|rangoon;cake|fish
tofu|Tofu|extra firm tofu||350|(?:tofu|tempeh)|tofu|dessert;soup;puff|
garlic|Garlic|fresh garlic|136|4|garlic|garlic|bread;powder;salt;sauce;minced;black;pickled;sausage;stem;sprout;chive|
ginger|Ginger|fresh ginger|96|15|ginger|ginger|ale;tea;beer;candy;cookie;snap;sushi;pickled;chew|
green-onion|Green onions|green onions|100|15|(?:green onion|scallion|spring onion|chive)|onion|dip;cake;pancake;chip|
onion-red|Red onion|red onions|150|170|red onion|red|pickled|
shallot|Shallots|shallots|150|40|shallot|shallot|fried|
fried-onions|Crispy fried onions|crispy fried onions|55||(?:fried|crispy) onion|fried onion;crispy onion;french||
pearl-onion|Yellow onions|yellow onions|150|15|pearl onion|onion|green;ring;dip|
onion|Yellow onions|yellow onions|150|170|onion|onion|green;ring;dip;red;powder;soup;fried;pickled;chip;sweet|
leek|Leeks|leeks|89|150|leek|leek|soup|
celery|Celery|celery|101|40|celery|celery|salt;seed;root;stick|
pork-ribs|Pork ribs|pork back ribs||1100|\\bribs\\b(?! celery)|rib|sauce|meat pork
carrot|Carrots|carrots|128|61|carrot|carrot|cake;juice;baby;frozen;pea|
hash-browns|Hash browns|frozen hash browns|105||(?:hash ?brown|tater tots|french fries|frozen potato)|hash|mcd|
sweet-potato|Sweet potatoes|sweet potatoes|133|200|(?:sweet potato|yam)|sweet potato|fries;chip;frozen;noodle;puree|
potato|Potatoes|russet potatoes|150|200|potato(?!.*(?:gnocchi|starch))|potato|chip;sweet;frozen;salad;mash;soup;fries;instant|
mushroom|Mushrooms|white mushrooms|80|18|mushroom|mushroom|soup;can;dried;sauce;stuffed;gravy;piece|
bell-pepper|Bell peppers|green bell peppers|149|160|(?:(?:bell|green|red|sweet|yellow|orange|poblano) (?:\\w+ )?peppers?|capsicum|roasted (?:red )?pepper)|pepper|hot;stuffed;jalape;black;ground;roasted;dried;frozen|
jalapeno|Jalapeños|jalapeno peppers|90|14|(?:jalape|serrano|chil[ei] pepper|thai chil|red chil|hot pepper|habanero)|jalap|pickled;sauce;popper;chip;chee;can|
broccoli|Broccoli|broccoli crowns|90|300|broccoli|broccoli|slaw;soup;chinese;frozen;chee;rabe|
cauliflower|Cauliflower|cauliflower|107|600|cauliflower|cauliflower|rice;pizza;frozen;breaded|
zucchini|Zucchini|zucchini|124|196|(?:zucchini|summer squash|yellow squash|pattypan|courgette)|zucchini|noodle;bread;stick|
squash-acorn|Acorn squash|acorn squash|140|650|(?:acorn|spaghetti|delicata) squash|squash|soup;frozen;cubed;noodle|
squash|Butternut squash|butternut squash|140|1000|(?:squash|pumpkin(?! pie))|squash|soup;frozen;cubed;noodle|
eggplant|Eggplant|eggplant|82|450|eggplant|eggplant|dip;pickled;breaded|
cabbage|Cabbage|green cabbage|89|900|(?:cabbage|coleslaw|slaw)|cabbage|red;roll;napa;pickled;kimchi|
kale|Kale|kale|40|200|(?:kale|collard|swiss chard|chard)|kale|chip;salad;caesar|
spinach|Spinach|spinach|30|280|(?:spinach|arugula|baby greens|mixed greens)|spinach|dip;frozen;pasta;water;pie;ricotta|
lettuce|Romaine lettuce|romaine lettuce|47|400|(?:lettuce|romaine|salad greens)|lettuce;romaine|kit;caesar;salad|
cucumber|Cucumber|english cucumber|120|300|cucumber|cucumber|pickle;water;dip|
asparagus|Asparagus|asparagus|134|16|asparagus|asparagus|can;pickled;frozen|
peas|Frozen peas|frozen green peas|145||(?:\\bpeas\\b|peas and carrots|mixed vegetables|frozen (?:\\w+ )?vegetables)|pea|chick;snap;snow;carrot;soup;butter|
snap-peas|Snap peas|sugar snap peas|98||(?:snap pea|snow pea|bean sprout)|snap;snow|crisp;chip|
corn|Corn|frozen corn kernels|154|90|\\bcorn\\b(?! ?(?:starch|meal|syrup|tortilla|chip))|corn|starch;chip;pop;dog;syrup;tortilla;cream;bread|
bok-choy|Bok choy|bok choy|70|150|(?:bok ?choy|pak choi|napa)|bok;choy;choi|kimchi|
brussels|Brussels sprouts|brussels sprouts|88|19|brussels? sprout|brussel|frozen|
avocado|Avocado|avocado|150|170|(?:avocado|guacamole)|avocado|oil;dip;guac;dress;mayo|
lemon|Lemons|lemons|240|100|lemon|lemon|ade;juice;tea;pepper;tart;pie;cookie;water;dish;clean;auto|
lime|Limes|limes|240|67|\\blimes?\\b|lime|juice;chip;tortilla;water;cordial;soda|
orange|Oranges|navel oranges|240|180|(?:\\borange|mandarin)|orange|juice;drink;pop;soda;pepper;tea|
apple|Apples|apples|125|180|\\bapples?\\b(?! cider)|apple|juice;sauce;pie;chip;cider;dried;snack;pine|
pineapple|Pineapple|canned pineapple|165|398|pineapple|pineapple|juice;drink;dried;frozen|
mango|Mango|mango|165|200|mango|mango|juice;chutney;dried;drink;frozen;lassi|
cranberries|Dried cranberries|dried cranberries|120||(?:cranberr|raisin)|cranberr|juice;sauce;bar|
wine|Cooking wine|cooking wine|235||(?:\\bwine\\b|sherry|marsala|mirin|shaoxing|\\bbeer\\b|\\bstout\\b|vermouth|\\bale\\b)|wine;mirin|vinegar;gum|
salt|Table salt|table salt|290||\\bsalt\\b|salt|sea;epsom;garlic;chip;butter|
cocoa|Cocoa powder|cocoa powder|85||cocoa|cocoa|butter;mix|
vanilla|Vanilla extract|vanilla extract|208||vanilla|vanilla extract||
`
export const foods=table.trim().split('\n').map(line=>{
 const [key,name,search,cup,one,said,must,not,tags]=line.split('|').length===9?line.split('|'):splitRow(line)
 return {key,name,search,cup:+cup||0,one:+one||0,said:new RegExp(said,'i'),must,not,tags:tags||''}
})
// What one weighs in a store, where a recipe counts smaller pieces: a bunch of celery, not a stalk.
export const soldOne={celery:500,garlic:45,'green-onion':100,asparagus:450,ginger:80,parsley:60,cilantro:60,basil:28,'thyme-fresh':20,'rosemary-fresh':20,kale:250,spinach:280,mushroom:227,radish:200,mint:28,dill:28,'bay':7}
// The recipe words may hold "|" inside brackets, so only the ones outside brackets part the columns.
function splitRow(line){
 const out=['']
 let deep=0
 for(let i=0;i<line.length;i++){
  const c=line[i]
  if(c==='(')deep++
  if(c===')')deep--
  if(c==='|'&&!deep)out.push('');else out[out.length-1]+=c
 }
 return out
}
export const foodFor=text=>foods.find(f=>f.said.test(text))

const marks={'½':.5,'¼':.25,'¾':.75,'⅓':1/3,'⅔':2/3,'⅛':.125,'⅜':.375,'⅝':.625,'⅞':.875}
const numeral='(?:\\d+\\s*[½¼¾⅓⅔⅛⅜⅝⅞]|\\d+\\s+\\d+\\/\\d+|\\d+\\/\\d+|\\d+(?:\\.\\d+)?|[½¼¾⅓⅔⅛⅜⅝⅞])'
const amountOf=s=>{
 let n=0
 for(const p of String(s).trim().replace(/([½¼¾⅓⅔⅛⅜⅝⅞])/g,' $1').trim().split(/\s+/))n+=marks[p]??(p.includes('/')?p.split('/')[0]/p.split('/')[1]:+p)
 return n
}
const weights={g:1,gram:1,kg:1000,oz:28.35,ounce:28.35,lb:453.6,pound:453.6},volumes={cup:1,c:1,tablespoon:1/16,tbsp:1/16,tbs:1/16,teaspoon:1/48,tsp:1/48,ml:1/240,l:1000/240,liter:1000/240,litre:1000/240,quart:4,pint:2}
const unitWord='(cups?|c|tablespoons?|tbsps?|tbs|teaspoons?|tsps?|grams?|g|kg|ml|l|lit(?:er|re)s?|quarts?|pints?|ounces?|oz|pounds?|lbs?)\\b'
const singular=u=>{u=u.toLowerCase();return u in weights||u in volumes?u:u.replace(/s$/,'')}

// "1 (15-ounce) can black beans, drained" is {key:'black-beans',grams:425}. Null when the food or amount is unknown.
export function readLine(raw){
 const r=readAmount(raw)
 // A cup of cooked rice starts as a third of a cup dry, and a lemon is about half juice.
 if(r&&/^(?:rice|rice-brown|quinoa|barley|pasta|lentils)$/.test(r.key)&&/(?<!un)\bcooked\b|leftover/i.test(raw)&&/cup/i.test(raw))r.grams/=2.8
 if(r&&/^(?:lemon|lime|orange)$/.test(r.key)&&/juice/i.test(raw)&&/cup|spoon|tbsp|tsp|ml/i.test(raw))r.grams*=2
 return r
}
// "1 and 1/2 cups", "3 ⁄4 cup" and "one 13 ounce can" in one shape.
const tidy=s=>s.replace(/\s*⁄\s*/g,'/').replace(/^one\b/i,'1').replace(/(\d)\s+and\s+(?=\d+\/\d)/g,'$1 ')
function readAmount(raw){
 const line=tidy(raw).replace(/(\d)-(ounce|oz|pound|lb|gram|g|inch)/gi,'$1 $2').replace(/\s+/g,' ').trim()
 // The food's own name comes before a comma or bracket. "(or chicken broth)" is only another idea.
 const name=line.replace(/\([^)]*\)?/g,' ').split(/\bor\b(?! more)/i)[0].replace(/\s+/g,' ').trim(),main=name.replace(/,.*/,''),clean=main.replace(new RegExp('^(?:about |approximately )?'+numeral+'.*?(?=[a-z])','i'),'').trim()
 const food=foodFor(name.includes('cooked')||name.includes('shredded')||name.includes('canned')?name:clean)||foodFor(name)||foodFor(line)
 if(!food)return null
 const optional=/\boptional\b|for (?:garnish|serving|topping)|to serve|\bgarnish/i.test(line)
 const start=line.match(new RegExp('^(?:about |approximately |heaping |scant )?('+numeral+')(?:\\s*(?:-|–|to)\\s*'+numeral+')?\\s*x?\\s*','i'))
 if(!start){
  const whole=/^(?:a|one|an)\b/i.test(line)&&food.one?food.one:0
  // "Salt to taste" uses a pinch.
  return {key:food.key,grams:whole||(food.cup?food.cup/48:food.one||0),optional}
 }
 const n=amountOf(start[1]),rest=line.slice(start[0].length)
 const plus=grams=>{const more=line.match(new RegExp('(?:\\bplus\\b|\\+)\\s*('+numeral+')\\s*'+unitWord,'i'));return grams+(more?grammed(amountOf(more[1]),singular(more[2]),food):0)}
 // "2 (14.5 ounce) cans" and "1 14 oz can": a count, then the size of each.
 const each=rest.match(new RegExp('^\\(?\\s*('+numeral+')\\s*(?:-|–|to)?\\s*(?:'+numeral+')?\\s*'+unitWord+'[^)]*\\)?','i'))
 if(each){const g=grammed(amountOf(each[1]),singular(each[2]),food);if(g)return {key:food.key,grams:n*g,optional}}
 const unit=rest.match(new RegExp('^'+unitWord,'i'))
 if(unit){const g=plus(grammed(n,singular(unit[1]),food));return g?{key:food.key,grams:g,optional}:null}
 // "2 large chicken breasts (about 1.5 pounds)": the weight says more than the count.
 const said=line.match(new RegExp('\\((?:about |approximately |approx\\.? |roughly )?('+numeral+')\\s*(?:-|–|to)?\\s*(?:'+numeral+')?\\s*(ounces?|oz|pounds?|lbs?|grams?|g|kg)\\b([^)]*)\\)','i'))
 if(said){const g=amountOf(said[1])*weights[singular(said[2])];return {key:food.key,grams:/each/i.test(said[3])?n*g:g,optional}}
 if(/^(?:pinch|dash)/i.test(rest))return {key:food.key,grams:food.cup?food.cup/384*n:1,optional}
 if(/^(?:small )?(?:bunch|handful)/i.test(rest)&&/parsley|cilantro|basil|dill|mint|green-onion|thyme|kale|spinach/.test(food.key))return {key:food.key,grams:n*(food.key==='green-onion'?100:/kale|spinach/.test(food.key)?200:/^handful/i.test(rest)?15:50),optional}
 if(/^sprigs?/i.test(rest))return {key:food.key,grams:n*1.5,optional}
 if(/^(?:whole |large |medium |small )?heads?/i.test(rest)&&food.key==='garlic')return {key:food.key,grams:n*45,optional}
 if(/^sticks?/i.test(rest)&&food.key==='butter')return {key:food.key,grams:n*113,optional}
 if(/^slices?/i.test(rest)&&food.key==='baguette')return {key:food.key,grams:n*30,optional}
 return food.one?{key:food.key,grams:n*food.one,optional}:null
}
function grammed(n,unit,food){
 if(unit in weights)return n*weights[unit]
 return food.cup?n*volumes[unit]*food.cup:0
}

// Everything a recipe uses. Null when a needed ingredient cannot be read, so a meal never looks cheaper than it is.
export function readItems(items){
 const uses=new Map(),missed=[]
 for(const said of items){
  const raw=tidy(said)
  if(/^(?:for the|[^\d½¼¾⅓⅔⅛]*:$)|^[^a-z]*(?:(?:cups?|tablespoons?|tbsp|teaspoons?|ml|quarts?|l)\b)?\s*(?:\([^)]*\)\s*)?(?:(?:hot|cold|warm|boiling|ice|pasta|reserved|starchy|tap|lukewarm|filtered|fresh|room[- ]temperature)\s+)*(?:water|ice)\b/i.test(raw))continue
  const parts=/\bsalt\s*(?:and|&|\+)\s*(?:\w+ ){0,3}pepper\b/i.test(raw)&&!/seasoning/i.test(raw)?['½ teaspoon salt','¼ teaspoon black pepper']:[raw]
  for(const p of parts){
   const r=readLine(p)
   if(r?.optional)continue
   if(!r||!(r.grams>0)){if(!/\boptional\b|garnish|for serving|to serve|topping|to taste/i.test(p))missed.push(p);continue}
   uses.set(r.key,(uses.get(r.key)||0)+r.grams)
  }
 }
 return {uses:[...uses].map(([k,g])=>[k,g<10?Math.round(g*10)/10:Math.round(g)]),missed}
}
