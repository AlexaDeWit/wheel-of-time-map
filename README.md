# Wheel of Time map

Robert Jordan's world, in three dimensions, to fly over in a browser. You can hang above the whole globe, follow the Erinin down to Tear, or land on the Green in Emond's Field and look about. Where things lie and what they look like comes from the books, never from the TV series, and where the books are silent the map says so.

**[Fly it here.](https://alexadewit.github.io/wheel-of-time-map/)** To keep a copy instead, download `wheel-of-time-map.zip` from the [releases](https://github.com/AlexaDeWit/wheel-of-time-map/releases), unzip it and open `index.html`.

The map is never finished. An AI, Claude, does most of the building, and adds a town here and a river there as it reads. What changed lately is under "What's new" on the map.

## Working on it

Run `npm install` and then `npm run dev`. Until you have baked the real world, which `npm run bake` does in about a quarter of an hour the first time and a few minutes after that, you will be flying over a small invented one made for testing. `npm run check` runs everything that has to pass before a merge.

[BUILD.md](docs/BUILD.md) explains how the map is made and improved, and is the one to start with. From there, [ENGINE.md](docs/ENGINE.md) is about drawing things, [FORMAT.md](docs/FORMAT.md) about recording what the books say, and [VOICE.md](docs/VOICE.md) about how we write. If you would like to help, [CONTRIBUTING.md](CONTRIBUTING.md) says what we can and can't accept.

## License

Our own code and writing are under the [BSD 3-Clause License](LICENSE). This is an unofficial fan project. The names, places and story of *The Wheel of Time* belong to their owners and aren't licensed here. The [notice](NOTICE.md) says so in full, and sets out the rules we follow in using the books.
