import {
  AlignmentType, BorderStyle, HeightRule, Paragraph, Table, TableCell, TableLayoutType,
  TableRow, TextRun, VerticalAlign, WidthType
} from 'docx';

export const colors = {
  navy: '203D67', blue: '31567D', pale: 'E6EFF8', mist: 'F3F7FB',
  ink: '202B38', muted: '42566C', rule: '97A9BC', white: 'FFFFFF'
};
const font = 'Arial';
export const run = (text, options = {}) => new TextRun({
  text: String(text ?? ''), font, color: colors.ink, size: 22, ...options
});
export function paragraph(children, options = {}) {
  return new Paragraph({
    spacing: { before: 0, after: 30, line: 258 },
    ...options, children: Array.isArray(children) ? children : [run(children)]
  });
}
export function lines(value, options = {}, paragraphOptions = {}) {
  const text = value === ' ' ? ' ' : (String(value ?? '').trim() || '—');
  return text.split(/\r?\n/).map(line => paragraph([run(line, options)], paragraphOptions));
}
export const cell = (content, options = {}) => ({
  paragraphs: typeof content === 'string' || typeof content === 'number' ? lines(content) : content,
  ...options
});
const label = text => cell(lines(text, {bold:true,color:colors.navy,size:21}), {fill:colors.mist});
export const pair = (name, content) => ({cells:[label(name), cell(content)]});
export const bar = (title, span, repeat = false) => ({
  repeat, cells:[cell(lines(title, {bold:true,color:colors.white,size:23}, {keepNext:true}), {span,fill:colors.navy})]
});
export const headings = names => ({
  repeat:true, cells:names.map(text => cell(lines(text, {bold:true,size:20,color:colors.navy}, {keepNext:true}), {fill:colors.pale}))
});
export const dataRow = (values, size = 22) => ({
  cells:values.map(text => cell(lines(text, {size})))
});
const stroke = {style:BorderStyle.SINGLE,size:5,color:colors.rule};

export function frame(width, weights, rows) {
  const sum = weights.reduce((a,b) => a+b, 0);
  const cols = weights.map(w => Math.floor(width*w/sum));
  cols[cols.length-1] += width-cols.reduce((a,b)=>a+b,0);
  return new Table({
    width:{size:width,type:WidthType.DXA}, columnWidths:cols, layout:TableLayoutType.FIXED,
    alignment:AlignmentType.CENTER,
    borders:Object.fromEntries(['top','bottom','left','right','insideHorizontal','insideVertical'].map(side=>[side,stroke])),
    rows:rows.map(row=>{
      let column=0;
      return new TableRow({
        tableHeader:!!row.repeat, cantSplit:row.keep !== false,
        ...(row.minHeight?{height:{value:row.minHeight,rule:HeightRule.ATLEAST}}:{}),
        children:row.cells.map(c=>{
          const span=c.span||1, size=cols.slice(column,column+span).reduce((a,b)=>a+b,0);
          column+=span;
          return new TableCell({
            width:{size,type:WidthType.DXA},columnSpan:span,verticalAlign:c.align||VerticalAlign.TOP,
            margins:c.margins||{top:72,bottom:68,left:107,right:107},
            ...(c.fill?{shading:{fill:c.fill}}:{}),
            children:c.paragraphs?.length?c.paragraphs:[paragraph(' ')]
          });
        })
      });
    })
  });
}
// A small empty paragraph keeps neighboring Word tables independent and editable.
export const gap = (pageBreakBefore=false) => paragraph([],{
  pageBreakBefore,keepNext:true,spacing:{before:0,after:0,line:pageBreakBefore?18:68,lineRule:'exact'}
});
export const labelled = (labelText, value) => [
  paragraph([run(labelText,{size:19,bold:true,color:colors.blue})],{keepNext:true,spacing:{after:45,line:219}}),
  ...lines(value)
];

