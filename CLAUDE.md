## Frontend : styles

Analyse ma demande en profondeur , identifie les détails essentiels et donne-mois une réponse precis, structurés et parfaitement adapté à mon objectif, evite les généralités et propose des solutions concretes 

- Utilise uniquement la palette et les variables définies dans `globals.css` (couleurs, rayons de bordure, ombres, espacements, polices).
- N'écris jamais de valeur en dur dans un composant : pas de couleur (`#fff`, `rgb(...)`), pas de `border-radius`, pas de taille ou d'ombre inventée.
- Si une valeur manque dans `globals.css`, ne l'invente pas. Dis-moi ce qui manque et propose le nom et la valeur, puis attends mon accord avant de l'ajouter.
- Avant de créer un style, lis `globals.css` pour voir ce qui existe déjà.

## Frontend : composants

- Un composant fait une seule chose et reste court. Si un fichier devient long, découpe-le en plus petits composants.
- Range chaque composant dans le dossier de sa fonctionnalité (ce qui est lié ensemble reste ensemble), en suivant la structure existante de `components/`.
- Avant de créer un composant, cherche s'il en existe déjà un qui fait la même chose (dans `components/ui` par exemple) et réutilise-le.
- Si le même bloc d'interface apparaît à deux endroits ou plus, crée un composant réutilisable et utilise-le partout. Ne duplique jamais le code.
- Dis-moi quand tu crées un nouveau composant partagé, et où tu l'as mis.