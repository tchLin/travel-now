# Bundled photo provenance

All 27 photographs are distributed under the CC0 1.0 public-domain dedication as recorded on their individual Wikimedia Commons file pages. This is not a claim that the photographs were never copyrighted or a guarantee about independent rights in depicted subjects. No current Unsplash/Pexels custom-license-only photo is bundled.

The checked-in `photo-catalog-source.json` preserves the original API metadata, author, archival links (where supplied), source URL, and per-file CC0 record. `app/assets/photos/credits.json` adds hashes, local dimensions, and review date (2026-12-07). Images were visually reviewed, resized to a maximum 1,800 px without upscaling, EXIF removed, and JPEG-compressed; gallery thumbnails are separate.

The three legacy asset paths now contain byte-identical copies of Kyoto lanes, Tsukiji market lunch, and Kyoto sunset, respectively, so existing saved trips remain compatible. Existing user-uploaded/embedded images are not replaced or covered by this audit.

| Image | Photographer | Source / CC0 record |
| --- | --- | --- |
| Kyoto lanes | Andre Benz trapnation | [File page](https://commons.wikimedia.org/wiki/File:Kyoto,_Japan_(Unsplash_MsMISAIe8Qw).jpg) |
| Kyoto in bloom | Jake weirick weirick | [File page](https://commons.wikimedia.org/wiki/File:Kyoto,_Japan_(Unsplash_kEgfUDQP-Os).jpg) |
| Bamboo canopy | Jason Ortego jasonortego | [File page](https://commons.wikimedia.org/wiki/File:Impressive_bamboo_canopy_(Unsplash).jpg) |
| Golden Pavilion | Kendall Henderson kendallhenderson | [File page](https://commons.wikimedia.org/wiki/File:Kinkaku-ji_golden_temple_(Unsplash).jpg) |
| Kyoto sunset | Andre Benz trapnation | [File page](https://commons.wikimedia.org/wiki/File:Epic_Sunset._(Unsplash).jpg) |
| Tokyo after dark | Andre Benz trapnation | [File page](https://commons.wikimedia.org/wiki/File:The_Path._(Unsplash).jpg) |
| A morning in Ginza | Daryan Shamkhali daryan | [File page](https://commons.wikimedia.org/wiki/File:Tokyo_crosswalk_(Unsplash).jpg) |
| Tsukiji market lunch | Jonathan Forage jonathanforage | [File page](https://commons.wikimedia.org/wiki/File:Sashimi_at_the_Tsukiji_Markets_-_Tokyo_Japan_(Unsplash).jpg) |
| Seoul rooftops | Emile-Victor Portenart emilevictorp | [File page](https://commons.wikimedia.org/wiki/File:Streets_of_Seoul_(Unsplash).jpg) |
| Busan from above | Hoil Ryu ckhi | [File page](https://commons.wikimedia.org/wiki/File:Busan_Tower_cityscape_(Unsplash).jpg) |
| Manhattan at night | Anders Jildén andersjilden | [File page](https://commons.wikimedia.org/wiki/File:Nighttime_Metropolis_(Unsplash).jpg) |
| San Francisco houses | Bernadette Gatsby bernagatsby | [File page](https://commons.wikimedia.org/wiki/File:Colorful_homes_(Unsplash).jpg) |
| Beijing at dusk | Ken Lawrence kenner_be | [File page](https://commons.wikimedia.org/wiki/File:China_At_Night_(Unsplash).jpg) |
| Shanghai waterfront | Riku Lu riku | [File page](https://commons.wikimedia.org/wiki/File:Downtown_with_rays_of_light_(Unsplash).jpg) |
| Paris in daylight | TheDigitalArtist | [File page](https://commons.wikimedia.org/wiki/File:Eiffel_tower_paris_france.jpg) |
| Paris rooftops | Keith Ito keithito | [File page](https://commons.wikimedia.org/wiki/File:Rooftops_(Unsplash).jpg) |
| A village in Provence | Anthony DELANOIX anthonydelanoix | [File page](https://commons.wikimedia.org/wiki/File:Les_Baux-de-Provence,_France_(Unsplash).jpg) |
| Seville rooftops | Johan Mouchet johanmouchet | [File page](https://commons.wikimedia.org/wiki/File:On_the_roofs_of_Seville_(Unsplash).jpg) |
| Royal Alcázar reflections | Christian Battaglia cdbattags | [File page](https://commons.wikimedia.org/wiki/File:Royal_Alc%C3%A1zar_of_Seville,_Sevilla,_Spain_(Unsplash).jpg) |
| Barcelona palms | Dozen monkeii | [File page](https://commons.wikimedia.org/wiki/File:Barcelona_palm_trees_(Unsplash).jpg) |
| Berlin skyline | 2197494 | [File page](https://commons.wikimedia.org/wiki/File:Berlin_Skyline_Architecture_City_Germany_Lights.jpg) |
| Bavarian countryside | Kai Dörner photoversum | [File page](https://commons.wikimedia.org/wiki/File:Rural_Bavarian_countryside_sunset_(Unsplash).jpg) |
| Bangkok Chinatown | Jakob Owens jakobowens1 | [File page](https://commons.wikimedia.org/wiki/File:Cinatown_(Unsplash).jpg) |
| Singapore waterfront | Igor Ovsyannykov igorovsyannykov | [File page](https://commons.wikimedia.org/wiki/File:Merlion_(Unsplash).jpg) |
| A road to the Colosseum | Tristan Taussac taussac | [File page](https://commons.wikimedia.org/wiki/File:Rome_Coliseum_(Unsplash).jpg) |
| Taipei from Elephant Mountain | Thomas Tucker through_these_eyes_photography | [File page](https://commons.wikimedia.org/wiki/File:Sunset_over_Taipei_City_(Unsplash).jpg) |
| Melbourne Southbank | Mike Wilson mkwlsn | [File page](https://commons.wikimedia.org/wiki/File:London_glow_(Unsplash).jpg) |

Rebuild with `python3 scripts/build-photo-library.py` (Pillow required). The source snapshot must be reviewed before adding or replacing records.
