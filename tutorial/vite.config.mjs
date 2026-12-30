import {defineConfig} from 'vite'
import {readFileSync,writeFileSync} from 'node:fs'

// Keep the distribution usable by double-clicking index.html, also with no network.
export default defineConfig({
  base:'./',
  server:{host:'127.0.0.1'},
  build:{modulePreload:false,cssCodeSplit:false,rollupOptions:{output:{inlineDynamicImports:true}}},
  plugins:[{
    name:'standalone-html', apply:'build', enforce:'post',
    closeBundle(){
      const dist = new URL('./dist/',import.meta.url)
      const read = path => readFileSync(new URL(path,dist),'utf8')
      const html=read('index.html')
        .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g,(_,url)=>'<style>'+read(url)+'</style>')
        .replace(/<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/g,(_,url)=>'<script type="module">'+read(url).replace(/<\/script/gi,'<\\/script')+'</script>')
      if(/(src|href)="\.\/assets\//.test(html))throw Error("Bundle still depends on external files")
      writeFileSync(new URL('index.html',dist),html)
    }
  }]
})
