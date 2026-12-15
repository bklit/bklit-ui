// plotly.js-basic-dist-min ships no types; react-plotly.js's factory takes it
// as `unknown`.
declare module "plotly.js-basic-dist-min" {
  const Plotly: unknown;
  export default Plotly;
}
