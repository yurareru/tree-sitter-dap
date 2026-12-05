# tree-sitter-dap

A tree-sitter grammar for [DAP](https://github.com/rafiathallah3/dap), a pseudocode language and interpreter. The grammar follows DAP's own lexer and parser.

```javascript
program ThisIsAProgram
dictionary
    n : integer
algorithm
    {{ Inisialisasi nilai n }}
    n <- 1

    for i = 1 to 10 do
        n <- n * i
    endfor

    print n
endprogram
```

## Usage (Neovim)

With [tree-sitter-manager.nvim](https://github.com/romus204/tree-sitter-manager.nvim):

```lua
vim.filetype.add { extension = { dap = "dap" } }

require("tree-sitter-manager").setup {
  ensure_installed = { "dap" },
  languages = {
    dap = {
      install_info = {
        url = "https://github.com/yurareru/tree-sitter-dap",
        queries = "queries",
      },
    },
  },
}
```
