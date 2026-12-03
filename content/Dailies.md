---
title: Dailies
description: A GNOME app that gathers daily guessing games like Wordle, Connections and Worldle in one window, inspired by Cartridges and Bazaar.
date: 2026-10-16
updated: 2026-11-30
tags:
  - Linux
  - GNOME
  - Flatpak
  - Python
type: project
draft: false
slug: dailies
coverImage: /images/projects/dailies.webp
coverImageAlt: The Dailies icon, a page torn off a pad with a three-by-three grid of grey, orange and blue tiles, above the name Dailies and the tagline "Play your daily guessing games in one place" on a soft pastel background.
socialImage: images/dailies/social-preview.png
featured: false
projectOrder: 15
status: In Progress
role: Full-stack developer
created: 2026
links:
  - type: repo
    label: Source repository
    href: https://github.com/Tim-van-Oudheusden/Dailies
info: A GNOME app for daily guessing games like Wordle, Connections and Worldle, inspired by Cartridges and Bazaar
---

# Dailies

![The Dailies icon: a page torn off a pad, filled by a three-by-three grid of grey, orange and blue guessing-game tiles](/content-assets/images/dailies/icon.svg)

A GNOME app that gathers daily guessing games like Wordle, Connections and Worldle in one window, inspired by Cartridges and Bazaar.

Play your daily guessing games in one place. That is the whole idea behind Dailies. Wordle was only the start, and now there is a daily puzzle for words, maps, songs, films and almost anything else, each on its own website. Dailies keeps them together in one native app, so you don't need a row of bookmarks to get through your morning games. I made a short introduction video that shows it in under a minute, and this page walks through the same steps in writing.

[Dailies - Introduction](https://www.youtube.com/watch?v=LrEyWpnOZiE)

## One home for your daily games

Dailies lists more than a hundred guessing games, from Wordle to Worldle. Every game is a tile with the game's own icon on a square tinted in its category's colour, its name, its category and how hard it is: Easy, Medium or Hard. A small badge on the corner of the icon shows the glyph of the category, and you can hide it in Preferences. A game without an icon of its own shows the glyph instead. Dailies is not a game itself and doesn't copy any game. Opening a tile takes you to the game's own website, exactly as its publisher made it.

The list keeps growing. Version 0.3.4 added thirteen games: Pips Hints, Movie to Movie, Puckdoku, Disorderly, More/less, Juxtastat, Cutle, Spellcheck, Krillion, Halfsies, Catfishing, Kinda Hard Golf and Daily orbs.

## Sorted into ten categories

The sidebar sorts the games into ten categories: Words, Numbers & Logic, Movies & TV, Geography, Video Games, Pictures & Colors, Trivia, Music, Sports and Food. To find one game, press `Ctrl` `F` and start typing. The search looks in the section you have open and forgives a typo in longer searches. If you only play in your own language, you can hide the games in other languages.

## Your favourites, all together

Star the games you play every day, or press `Ctrl` `D`, and they come together under Favorites at the top of the sidebar, in the order you choose. Starred something by accident? You can undo it. Once you have played a game, you can mark it as done today, by hand or automatically, so you can see at a glance what is still left. Your favourites can be exported to a file and imported on another computer.

![The Favorites section of Dailies with eight starred games, among them Wordle, Connections and Worldle, each with its own icon, a category badge on the icon's corner and a difficulty badge](/content-assets/images/dailies/favorites.png)

## See what's popular this week

Under This Week, two shelves show what other people are playing. Popular lists the games that are popular right now, and Trending the ones that are on the rise. Both are worked out every Monday from the [Tranco](https://tranco-list.eu) rank of each game's website, and Dailies picks up the new shelves the next time it refreshes, without needing an update.

![The Popular shelf for this week, with Pinpoint, Queens, Wordle and Connections in the first row](/content-assets/images/dailies/popular.png)

## Light or dark, it follows your style

Dailies is a native GNOME app, built with GTK 4 and libadwaita. It follows the light or dark style and the accent colour you picked for your desktop, so it looks like the rest of your apps instead of like a website in a window.

![The Words category of Dailies in the dark style, with Absurdle, Antiwordle, Betweenle and Blossom in the first row](/content-assets/images/dailies/dark-style.png)

## Play right inside Dailies

Games open in a built-in browser that remembers your logins and streaks between sessions. It has back, forward and reload buttons, and the header bar always shows the page title and the website it comes from. If you would rather play in your own browser, the Open games setting has three choices: the built-in browser, your default browser, or a command of your choice. A game's own menu can override that for just that game, and give it a session of its own so its logins stay apart from the others. Music games play their sound inside Dailies too.

If a game page fails to load or its page process ends, the log now names the site and the reason. The README's section on reporting a problem says how to capture it.

![Absurdle being played in the built-in browser, with back, forward and reload buttons and the page title and website in the header bar](/content-assets/images/dailies/built-in-browser.png)

## Simple and private

Dailies opens each game's own website, nothing more. You don't need an account, because there is nothing to sign up for. There is no tracking, and your favourites stay on your device. It also works offline: a copy of the game list is built in, and updating it from GitHub is a bonus rather than a requirement. The only things Dailies downloads are the game list, this week's shelves and the games' icons, all from GitHub, and the game pages you open.

## Adding a game

Missing a game? The [Add a game](https://github.com/Tim-van-Oudheusden/Dailies/issues/new?template=new-game.yml) form on GitHub is all you need. Each suggestion is checked automatically, and once I approve it, the game is added to the game list. Dailies picks it up the next time it refreshes, just like the weekly shelves.

## Trying it yourself

Dailies is still early, so releases are numbered 0.x. It is free and open source under GPL-3.0-or-later, available in English and Dutch, and runs on Linux as a Flatpak. The easiest way to install it is from [FlatPark](https://flatpark.org/apps/io.github.tim_van_oudheusden.Dailies/), which picks up every new release by itself, so `flatpak update` keeps Dailies current. The GNOME runtime comes from Flathub, so add both remotes and install:

```sh
flatpak --user remote-add --if-not-exists flatpark https://dl.flatpark.org/flatpark.flatpakrepo
flatpak --user remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
flatpak --user install flatpark io.github.tim_van_oudheusden.Dailies
```

Each release also has a bundle for x86_64 and one for aarch64 on the [releases page](https://github.com/Tim-van-Oudheusden/Dailies/releases/latest). A bundle doesn't update itself; the [installation steps](https://github.com/Tim-van-Oudheusden/Dailies#installing) explain both ways. Dailies isn't on Flathub.

## The artwork

The icon is today's page torn off a pad, filled by a guessing game's grid of tiles, so it shows both a daily page and the guessing games in one picture. The grid follows one game from the first guess to the solved row at the bottom. It has no binder rings and no coloured header band, so it doesn't read as a calendar. The tiles are blue and orange instead of green and yellow, to keep it clearly apart from Wordle.

The icon and the screenshots come from the [Dailies repository](https://github.com/Tim-van-Oudheusden/Dailies) and are licensed under GPL-3.0-or-later.
