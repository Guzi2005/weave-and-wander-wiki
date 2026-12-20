# 中国下辖区划底图

除台湾地区外，数据取自[阿里云 DataV 地理小工具](https://datav.aliyun.com/portal/school/atlas/area_selector)，按各省级区的 `areas_v3/bound/{adcode}_full.json` 分包。四川和贵州复用项目已有边界。目录反映图资快照；直辖市的区县、港澳分区及省级直辖县级单位均按各自层级收录。

台湾地区的 22 个县市采用 [Taiwan Atlas 2021.9.20](https://www.npmjs.com/package/taiwan-atlas/v/2021.9.20) 的 `counties-10t.json`，原始来源为[直辖市、县市界线（TWD97 经纬度）](https://data.gov.tw/dataset/7442)。已将 TopoJSON 弧段还原为经纬度多边形，并保留来源名称和代码。站内路径以 `tw-` 区分这套县市代码。
MIT License

Copyright (c) 2020 Daniel Kao

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

民族主要分布图使用的县界见 `ethnic-counties.json`，从 DataV [常德市](https://geo.datav.aliyun.com/areas_v3/bound/430700_full.json)和[三门峡市](https://geo.datav.aliyun.com/areas_v3/bound/411200_full.json)下辖区划中分别选取桃源县和渑池县。仅表示所述行政区范围。
