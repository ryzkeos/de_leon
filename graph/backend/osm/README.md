# OSM data

Drop OpenStreetMap JSON files in this folder, then run:

```bash
npm run seed:info
```

The script reads every `.json` file here, builds the road network and saves it to the database, together with the demo courts. Run it again whenever you add or change a file. Files that did not change are skipped. The backend picks up the new data on the next request, no restart needed.

## What to export

Use Overpass (https://overpass-turbo.eu) with the **Export > raw OSM data** option, or any tool that writes the Overpass JSON format (`{ "elements": [ ... ] }`). Export the area your courts are in and include:

- **Roads and paths** (ways with a `highway` tag). Required, this is what routes are built from.
- **Sports places** (`leisure=pitch`, `sports_centre`, `sports_hall`, `stadium`). Optional. Admins see them on the map when adding a court and can click one to fill in its name, sport and location.

A query that gets both for a bounding box (south, west, north, east):

```
[out:json][timeout:120];
(
  way["highway"]({{bbox}});
  nwr["leisure"~"^(pitch|sports_centre|sports_hall|stadium)$"]({{bbox}});
);
(._;>;);
out body;
```

The same for a named city, so you do not have to frame it on the map:

```
[out:json][timeout:300];
{{geocodeArea:Valenzuela, Metro Manila, Philippines}}->.a;
(
  way["highway"](area.a);
  nwr["leisure"~"^(pitch|sports_centre|sports_hall|stadium)$"](area.a);
);
(._;>;);
out body;
```

`out geom` and `out center` exports also work.

## Notes

- Several files are merged, so you can split a big city into parts. Roads that appear in two files are only stored once.
- Running `npm run seed:info` again is safe. Unchanged files are skipped, and a new, changed or removed file rebuilds the map from the files that are there, with no duplicates.
- Walking uses roads and footpaths. Driving uses roads only and follows one-way streets and speed limits.
- Roads marked `access=private` or `no` are skipped.
- GitHub rejects files over 100 MB. For a large area, split it into several files or keep it out of git.
- `npm run seed:reset` removes the imported network along with everything else.
