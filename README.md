# chat-bubbles

A Claude Code mod that draws the terminal chat as text-message bubbles, with colour themes you can switch from a list.

Your messages sit in a bubble on the right, Claude's replies in a bubble on the left, and a mascot shows while Claude works. Only the drawing changes: what Claude reads and what is saved stay the same.

This is a customized copy of [ussumant/claude-imessage-mod](https://github.com/ussumant/claude-imessage-mod). It adds colour themes, a settings file, border colours, more bubble styles and a theme picker.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install chat-bubbles --marketplace Nkinnas/chat-bubbles
```

Answer `y` to add the marketplace, pick a scope, then restart Claude Code.

## Pick a theme

```
/bubblestheme
```

This opens a list of the saved themes. Move with the arrow keys, press Enter to pick, Esc to close.

Themes included: `pink teal`, `purple red`, `christmas`, `christmas 2`, `spooky`, `spooky 2` and `new years`.

## Settings

Everything else is set in `bubbles-settings.txt`, in the plugin's folder. Save the file and the chat redraws within a second.

| Line | What it sets |
| --- | --- |
| `look` | the theme in use |
| `style` | the bubble shape: `block`, `pill`, `tail`, `round`, `step`, `border`, `step border` or `mac` |
| `typing` | what shows while Claude works: `mascot`, `logo`, `bounce` or `dots` |
| `tail`, `detail`, `status line`, `idle mascot`, `my text bold` | `on` or `off`. `detail` shows the tool steps |
| `sleep after` | minutes before the idle mascot falls asleep |
| `bubble width`, `max text width` | how wide a bubble can get |
| `side padding`, `top and bottom padding` | empty space inside a bubble |

## Make your own theme

Add a section to the bottom of `bubbles-settings.txt`. It then shows in `/bubblestheme`.

```
[new years]
claude bubble = #14054C
my bubble = #FFD376
claude border = #FFD376
my border = #14054C
my text = black
mascot colour = #CFCFCF
```

A colour is a name (`purple`, `blue`, `teal`, `green`, `yellow`, `orange`, `red`, `pink`, `black`, `white`), a code such as `#5E35B1`, or `default`.

`claude border` and `my border` apply to the `border` and `step border` styles. Leave them out and the border is a darker shade of the bubble.

## Good to know

- Built for the terminal, including the terminal inside VS Code. Other surfaces are left alone.
- The `mac` style needs the Bubble Caps font from `assets/`, added after your own font in the terminal's font list. The other styles need no font.
- Photos in the chat need macOS.
- Press Ctrl+O to see the full transcript, tool steps included.

## Credits

Based on [claude-imessage-mod](https://github.com/ussumant/claude-imessage-mod) by Sumant. Not affiliated with Apple or Anthropic. iMessage is a trademark of Apple Inc.

## License

MIT
