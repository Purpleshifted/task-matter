var Fa={angularity:.18,regularity:.35,entanglement:0,porosity:0,texture:.08,weight:.3,cohesion:.3,pull:.5,tension:.1,urgency:.3,prim:0,fold:0,flip:0,twist:0,bend:0,taper:.5,stretch:.5,facet:0,pa:.5,pb:.5,icon:0,bulge:.5,lean:0,dent:0,bump:0,count:1,arrange:0,fuse:.4},TM_GEO=["icon","angularity","regularity","entanglement","porosity","texture","weight","cohesion","prim","fold","flip","twist","bend","taper","stretch","facet","pa","pb","bulge","lean","dent","bump","count","arrange","fuse"],TM_INT=["prim","fold","flip","count","arrange"],
TM_PALETTES={dawn:["#a8c0ff","#f7c6d9","#c9b6ff"],sunset:["#ff8a5b","#ffc15e","#c34a7a"],forest:["#3f7d58","#a3c86b","#e8d9a0"],ocean:["#0f5c8c","#4fc1c9","#c8f0ee"],candy:["#ff7eb6","#7ee0ff","#fff07a"],ink:["#1d1d22","#6b6b78","#d8d8de"],
/* fg_*: colours read from the Figma Community files Hesse added (Dreamy Gradient Blur, 12 Free Holographic Light Gradients, Blobs Gradients and textures): front, third, back */
fg_venus:["#f22fb0","#ffc56f","#ff7bca"],fg_nebulae:["#174aff","#00c2ff","#ff29c3"],fg_alfheim:["#00ff85","#ff004d","#00fff0"],fg_saturn:["#cccbff","#ff7a00","#ff5858"],fg_poseidon:["#f22fb0","#1170ff","#42ddff"],fg_butterfly:["#575eff","#e478ff","#78ff86"],fg_light01:["#6233a9","#ff6dc1","#00e5ff"],fg_light09:["#ff3278","#82fff9","#ffe198"],fg_light12:["#0038ff","#ff4880","#00b0ff"],fg_boreal:["#ff7d45","#f585ff","#ef88cc"],fg_harmony:["#00c9d2","#ff7d45","#fdff85"],fg_pastel:["#00d4d4","#b6d89c","#40ffdc"],
/* ug_*: three-colour gradients taken from uiGradients (github.com/ghosh/uiGradients, MIT) */
ug_hazel:["#77a1d3","#79cbca","#e684ae"],ug_montecarlo:["#cc95c0","#dbd4b4","#7aa1d2"],ug_atlas:["#feac5e","#c779d0","#4bc0c8"],ug_radar:["#a770ef","#cf8bf3","#fdb99b"],ug_relay:["#3a1c71","#d76d77","#ffaf7b"],ug_lunada:["#5433ff","#20bdff","#a5fecb"],ug_azurlane:["#7f7fd5","#86a8e7","#91eae4"],ug_jshine:["#12c2e9","#c471ed","#f64f59"],ug_megatron:["#c6ffdd","#fbd786","#f7797d"],ug_unicornrainbow:["#f7f0ac","#acf7f0","#f0acf7"],ug_weddingdayblues:["#40e0d0","#ff8c00","#ff0080"],ug_redsunset:["#355c7d","#6c5b7b","#c06c84"]},
TM_PATTERNS={solid:0,gradient:1,patches:2,stripes:3,dots:4,grid:5,fractal:6},
sl={
plastic:{roughness:.48,metalness:0,clearcoat:.22,clearcoatRoughness:.4,envMapIntensity:.5,palette:["#ff7a59","#ffb199","#e0573a"]},
flock:{roughness:1,metalness:0,sheen:1,sheenRoughness:.42,sheenColor:"#ffffff",envMapIntensity:.55,palette:["#7d6bff","#a99dff","#5a49de"]},
pearl:{roughness:.23,metalness:.32,clearcoat:1,clearcoatRoughness:.12,iridescence:.85,iridescenceIOR:1.38,iridescenceThicknessMinimum:180,iridescenceThicknessMaximum:480,palette:["#9968ed","#36cbbb","#ed7ab9"]},
cobalt:{roughness:.14,metalness:.3,clearcoat:1,clearcoatRoughness:.07,palette:["#164bfa","#3ba5ff","#1826a5"]},
chrome:{roughness:.07,metalness:1,clearcoat:.4,clearcoatRoughness:.08,palette:["#eef2f8","#cfd6e2","#f8efe6"]},
obsidian:{roughness:.05,metalness:.15,clearcoat:1,clearcoatRoughness:.03,palette:["#17151d","#2b2540","#3c2f2a"]},
ceramic:{roughness:.83,metalness:0,clearcoat:.06,sheen:.15,sheenRoughness:.9,palette:["#20252c","#db987d","#a6cbc0"]},
glass:{roughness:.08,metalness:0,transmission:.97,thickness:.65,ior:1.46,dispersion:.35,clearcoat:1,clearcoatRoughness:.08,attenuationDistance:2.5,palette:["#9dd9ff","#ffae87","#e4a6ed"]},
frost:{roughness:.39,metalness:0,transmission:.96,thickness:.65,ior:1.36,clearcoat:.22,clearcoatRoughness:.3,attenuationDistance:4,palette:["#becbff","#b8f3ef","#e5d3fc"]},
jelly:{roughness:.2,metalness:0,transmission:.9,thickness:1.5,ior:1.34,attenuationColor:"#ff8fb6",attenuationDistance:1.4,clearcoat:.7,clearcoatRoughness:.12,palette:["#ffd0de","#ffe6b8","#d2f5df"]},
velvet:{roughness:.9,metalness:0,sheen:1,sheenRoughness:.4,sheenColor:"#ffcfe8",palette:["#5d2a78","#b33b70","#2d3d8a"]},
fur:{roughness:1,metalness:0,envMapIntensity:.5,sheen:.35,sheenRoughness:1,under:.55,strands:1,palette:zs},
moss:{roughness:1,metalness:0,sheen:.3,sheenRoughness:.8,sheenColor:"#e9ffd0",palette:["#55783a","#8aa64a","#3e5c34"],shell:{shells:12,length:.055,density:118,droop:0,width:.46,taper:.9,sparse:.18,shade:.38}},
thorn:{roughness:.55,metalness:0,clearcoat:.4,clearcoatRoughness:.3,palette:["#7a5a8c","#c46b7d","#4f6d8a"],shell:{shells:22,length:.21,density:9,droop:0,width:.47,taper:1.7,sparse:.42,shade:.62}}
},