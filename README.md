# silverimage Print Studio

[![M8ven Score](https://m8ven.ai/badge/mcp/silver-image-print-studio-w2t64a?v=cbd3ec16401a86add8ad083b1d1342ee)](https://m8ven.ai/mcp/silver-image-print-studio-w2t64a?s=readme&mp=tqltk0.Bwg7uTDmpChvhqM04I7RYt)

What size file should you send for an 850 mm roll-up? The visible panel is **850 × 2000 mm**. Add 5 mm of bleed on each edge and 30 mm below the panel for the cassette. The artwork comes to **860 × 2040 mm**.

Use this free [Silver Image London](https://www.silverimagelondon.com/) extension in Gemini CLI or Antigravity to check artwork sizes, find PDF templates and get the minimum pixel dimensions for print. The three read-only tools run locally. For a visual preview or an approval proof, open [silverimage Print Studio](https://www.silverimagelondon.com/print-studio) in a browser.

## Download the Print Pack

[Download the free Print Pack (ZIP, 24 KB)](https://www.silverimagelondon.com/public/downloads/silverimage-print-pack.zip?v=1) or read the [Print Pack guide](https://www.silverimagelondon.com/print-studio#print-pack). Extract the ZIP and open `START-HERE.html`. It includes eight full-size PDF templates for UK and US business cards and five widths of roll-up banner, plus seven PNG masks for extending backgrounds. Keep the masks out of the print file.

## Connect a remote MCP client

If your assistant supports Streamable HTTP, add this server URL to its MCP settings.

```text
https://www.silverimagelondon.com/mcp
```

No API key is required. Try `list_formats` with the query `roll-ups`, then call `print_template` with `roll-up-banner-850`. For a custom rectangular print, use `calculate_bleed`. The [official MCP Registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/com.silverimagelondon%2Fprint-studio/versions/latest) lists the endpoint and current version.

Remote calls send the search terms, product keys or dimensions to Silver Image London through Cloudflare. Use only print specifications and keep personal information and artwork private. Choose either this remote connection or the local installation below to avoid duplicate tools.

## Install

Install [Node.js](https://nodejs.org/) 22.13 or later and make sure `node` is on your PATH. The extension includes the compiled MCP server. You do not need an API key, a Silver Image account or an npm install.

### Gemini CLI

```sh
gemini extensions install https://github.com/silver-image/print-studio
```

Review the extension details, confirm installation and start a fresh Gemini CLI session. Use `/mcp` to check the server named `silverimage`. To remove the extension, run `gemini extensions uninstall silverimage-print-studio`.

### Antigravity

Download the [plugin ZIP](https://github.com/silver-image/print-studio/releases/latest/download/silverimage.zip), extract the contents into a new folder named `silverimage` and run the following from its parent folder.

```sh
agy plugin validate --strict ./silverimage
agy plugin install ./silverimage
agy plugin list
```

To remove the plugin, run `agy plugin uninstall silverimage`.

## Try it

- “Find a double-sided UK business card template. What artwork size do I need at 300 PPI?”
- “Compare the artwork sizes for an 850 mm and a 1000 mm roll-up. Show me where the visible panel ends.”
- “Can I use the assembled width of a 6 m fabric display as my PDF width?”

| Product | Visible or trimmed size | Artwork including allowances | Minimum pixels |
| --- | --- | --- | --- |
| [UK business card](https://www.silverimagelondon.com/print-studio#business-cards) | 85 × 55 mm | 91 × 61 mm | 1075 × 721 at 300 PPI |
| [US business card](https://www.silverimagelondon.com/print-studio#business-cards?src=138&size=1) | 89 × 51 mm | 95 × 57 mm | 1123 × 674 at 300 PPI |
| [850 mm roll-up](https://www.silverimagelondon.com/print-studio#roll-up-banner-850) | 850 × 2000 mm | 860 × 2040 mm | 5079 × 12048 at 150 PPI |

Bleed is extra artwork beyond the trim line. Keep important text inside the finished area. A roll-up also needs material inside the cassette. For a fabric display, the assembled dimensions describe the frame. Use its specific production template for seams and finishing.

## What the tools return

| Tool | Example input | Result |
| --- | --- | --- |
| `list_formats` | `{"query":"850mm rollup"}` | Matching format keys. Omit the query to list every option. |
| `print_template` | `{"format":"roll-up-banner-850"}` | Measurements, a product link and a PDF template when available. |
| `calculate_bleed` | `{"width":210,"height":297,"bleed":3,"ppi":300}` | A flat A4 sheet needs 216 × 303 mm of artwork, or 2552 × 3579 pixels. |

The catalogue has 56 presets, including 32 calculated sizes and 24 reference layouts, plus two additional business card variants. Eight options have direct PDF links. Reference layouts give guidance only. The flat calculator accepts millimetres and rounds up each pixel dimension. Use product presets for cassette allowances. Check the supplier's specifications before printing.

## Data and support

The server takes format keys, English search terms and numbers over local standard input/output. It does not open artwork, send files, contact a printer or place orders. The host assistant's own data settings apply to your conversation. Links open separately and identify the referring integration. See the [website privacy policy](https://www.silverimagelondon.com/privacy).

For help, email [Silver Image London](mailto:info@silverimagelondon.com) with the product and extension version. Please omit customer files or personal details from public issues.

## Reproduce the build

With the source checkout, run `npm ci --ignore-scripts`, then `npm run build` and `npm test`. The tests start both packaged configurations and check the catalogue, reference layouts, pixel rounding and invalid inputs. See [third-party notices](THIRD-PARTY-NOTICES.txt).

Published by Silver Image Creation Limited.

## Licence

Silver Image Print Studio is free to use, including for business purposes. See the [licence](LICENSE) for permissions and restrictions. Third-party components retain their [own licences](THIRD-PARTY-NOTICES.txt).
