// 1️⃣ Carte centrée sur le Maroc
var map = L.map('map').setView([32.5, -6], 6);

// 2️⃣ Fond OSM
var osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors'
}).addTo(map);

// 3️⃣ Fonction couleur
function getColor(d) {
    return d > 300 ? '#800026' :
           d > 295 ? '#BD0026' :
           d > 290 ? '#E31A1C' :
           d > 285 ? '#FC4E2A' :
           d > 280 ? '#FD8D3C' :
           d > 275 ? '#FEB24C' :
           d > 270 ? '#FED976' :
                     '#FFEDA0';
}

// 4️⃣ Limites du Maroc
fetch('Region.geojson')
.then(res => res.json())
.then(regionData => {
    L.geoJSON(regionData, { style: { color: 'black', weight: 2, fillOpacity: 0 } }).addTo(map);
});

// 5️⃣ Charger GeoJSON existant et créer animation simulée
var geojsonData;
var geojsonLayer;

fetch('maroc_data_filtered.geojson')
.then(res => res.json())
.then(data => {
    geojsonData = data;

    // Créer un tableau avec valeurs simulées pour 3 heures
    geojsonData.features.forEach(f => {
        f.properties.temps = [
            f.properties.value,           // heure 0
            f.properties.value + 1,       // heure 1
            f.properties.value + 2        // heure 2
        ];
    });

    // Afficher couche initiale
    updateLayer(0);

    // Slider pour animation temporelle
    var slider = document.getElementById('timeSlider');
    var sliderValue = document.getElementById('sliderValue');

    slider.addEventListener('input', function() {
        var hour = Number(slider.value);
        sliderValue.textContent = hour;
        updateLayer(hour);
    });
});

// Fonction pour mettre à jour la couche selon l’heure
function updateLayer(hourIndex) {
    if(geojsonLayer) {
        map.removeLayer(geojsonLayer);
    }

    geojsonLayer = L.geoJSON(geojsonData, {
        pointToLayer: function(feature, latlng) {
            return L.circleMarker(latlng, {
                radius: 5,
                fillColor: getColor(feature.properties.temps[hourIndex]),
                color: "#000",
                weight: 0.5,
                opacity: 1,
                fillOpacity: 0.8
            });
        },
        onEachFeature: function(feature, layer) {
            // Création du popup avec mini-graphique
            var canvasId = 'chart_' + Math.random().toString(36).substr(2, 5);
            layer.bindPopup('<canvas id="'+canvasId+'" width="150" height="80"></canvas>');

            layer.on('popupopen', function() {
                var ctx = document.getElementById(canvasId).getContext('2d');
                new Chart(ctx, {
                    type: 'line',
                    data: {
                        labels: ['H0','H1','H2'],
                        datasets: [{
                            label: 'Temp (K)',
                            data: feature.properties.temps,
                            borderColor: 'red',
                            backgroundColor: 'rgba(255,0,0,0.2)',
                            fill: true
                        }]
                    },
                    options: {
                        responsive: false,
                        animation: false,
                        plugins: { legend: { display: false } },
                        scales: { y: { beginAtZero: false } }
                    }
                });
            });
        }
    }).addTo(map);
}

// 6️⃣ Légende
var legend = L.control({position: 'bottomright'});

legend.onAdd = function(map) {
    var div = L.DomUtil.create('div', 'legend');
    div.innerHTML += "<h4>Température (K)</h4>";

    var grades = [270, 275, 280, 285, 290, 295, 300];
    for (var i = 0; i < grades.length; i++) {
        div.innerHTML +=
            '<i style="background:' + getColor(grades[i] + 1) + '"></i> ' +
            grades[i] + (grades[i+1] ? ' – ' + grades[i+1] + '<br>' : '+');
    }
    return div;
};
legend.addTo(map);

// 7️⃣ WMS ERA5 (remplace par ton URL réel)
var era5Layer = L.tileLayer.wms("LIEN_WMS_ERA5", {
    layers: 't2m',
    format: 'image/png',
    transparent: true,
    attribution: "ERA5"
});

var baseMaps = { "OSM": osmLayer };
var overlayMaps = { "Température ERA5": era5Layer };
L.control.layers(baseMaps, overlayMaps).addTo(map);
