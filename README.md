# JSON 透镜

在浏览器里检查 JSON。出错时给出行号和列号，不把内容发到服务器。

在线使用：https://yunzhao-commits.github.io/json-lens/

## 能做的事

- 检查语法。末尾多余逗号、键没有引号、字符串没结束，都会标出位置。
- 格式化或压缩。
- 按路径取值：`$.store.book[0].title`、`$..title`、`$.store.book[*].title`、`$['a.b']`。
- 对比两份 JSON，列出新增、删除、改动的路径。数组按下标比较。
- 把「对象组成的数组」转成 CSV。

同一个键出现两次时，保留后一次，并给出警告。这和常见解析器的结果一致。

## 本地运行

直接打开 `index.html`。

```bash
node --test lens.test.js
```

## 许可

MIT
