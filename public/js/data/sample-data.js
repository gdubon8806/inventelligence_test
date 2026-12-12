/* ============================================================
   data/sample-data.js — Datos de prueba por segmento
   Se incluyen en el código para que la demo funcione sin servidor.
   Los mismos datos están en la carpeta /data como archivos CSV.
   ============================================================ */
(function (App) {
  const HEADER = 'sku,producto,categoria,stock_actual,lead_time_dias,costo_unitario,sem1,sem2,sem3,sem4,sem5,sem6,sem7,sem8';

  App.sampleData = {
    ferreteria: {
      label: 'Ferretería', icon: 'tool',
      csv: `${HEADER}
SKU-001,Cemento gris 42.5 kg,Construcción,60,3,210,70,75,68,80,85,82,90,95
SKU-014,Tornillo drywall 1in (caja 100),Tornillería,40,5,95,120,125,128,130,135,132,138,140
SKU-022,Varilla corrugada 3/8,Construcción,150,7,128,40,38,45,42,44,41,46,43
SKU-031,Pintura látex blanca (galón),Pinturas,18,10,420,12,14,15,13,16,18,17,19
SKU-045,Llave de paso 1/2,Fontanería,220,7,145,6,5,7,4,6,5,4,5
SKU-052,Cinta aislante negra,Electricidad,90,4,28,30,28,35,32,30,33,31,34
SKU-060,Tubo PVC 1/2 (6 m),Fontanería,45,6,88,25,27,30,28,32,35,33,36
SKU-073,Silicón transparente,Pinturas,75,5,110,3,2,4,2,1,2,1,1
SKU-080,Brocha 3in,Pinturas,25,8,65,10,9,11,12,10,11,13,12
SKU-088,Clavo 2 1/2in (libra),Tornillería,300,4,22,85,90,88,92,95,90,94,96
SKU-095,Lija #100 (pliego),Pinturas,12,6,15,15,14,16,18,17,19,20,22
SKU-102,Candado 40 mm,Seguridad,64,12,185,2,3,2,1,2,2,3,2`,
    },
    farmacia: {
      label: 'Farmacia', icon: 'pill',
      csv: `${HEADER}
MED-001,Acetaminofén 500 mg (caja 100),Analgésicos,35,4,180,48,50,52,55,58,62,66,70
MED-007,Ibuprofeno 400 mg (caja 50),Analgésicos,60,4,150,30,28,32,31,29,33,30,32
MED-012,Loratadina 10 mg (caja 10),Antialérgicos,22,5,95,14,15,13,16,18,17,19,21
MED-018,Amoxicilina 500 mg (caja 21),Antibióticos,8,6,210,9,10,8,11,10,12,11,13
MED-025,Suero oral sabor coco,Hidratación,140,3,32,25,22,20,18,16,15,13,12
MED-031,Vitamina C 1 g efervescente,Vitaminas,95,7,120,6,5,6,4,5,4,5,4
MED-036,Omeprazol 20 mg (caja 14),Gastrointestinal,40,5,110,20,21,19,22,20,21,23,22
MED-042,Alcohol gel 250 ml,Higiene,30,3,55,35,33,36,38,34,37,40,42
MED-048,Jarabe para la tos 120 ml,Respiratorios,12,5,135,10,12,14,16,19,22,25,28
MED-053,Curitas (caja 100),Primeros auxilios,48,8,85,4,5,4,3,5,4,4,3
MED-060,Termómetro digital,Equipos,15,10,160,2,3,2,2,3,2,3,2
MED-066,Mascarilla desechable (caja 50),Higiene,70,4,90,15,14,16,15,17,16,15,18`,
    },
    distribuidora: {
      label: 'Distribuidora', icon: 'truck',
      csv: `${HEADER}
DIS-101,Arroz 25 lb (saco),Granos,180,10,520,95,100,98,105,110,108,115,120
DIS-108,Frijol rojo 25 lb (saco),Granos,90,12,610,60,62,58,65,63,66,64,68
DIS-115,Aceite vegetal 1 L (caja 12),Aceites,300,7,640,70,72,75,71,74,73,76,75
DIS-122,Azúcar 5 lb (fardo 10),Endulzantes,140,8,410,50,52,55,53,56,58,57,60
DIS-129,Harina de trigo 50 lb (saco),Harinas,45,14,780,18,20,19,21,22,20,23,24
DIS-136,Pasta larga 200 g (caja 24),Pastas,420,6,350,25,22,24,20,18,17,16,15
DIS-143,Sardina en lata (caja 48),Enlatados,260,15,890,8,7,9,6,8,7,6,7
DIS-150,Café molido 400 g (caja 20),Bebidas,75,9,1150,28,30,29,31,33,32,34,35
DIS-157,Leche en polvo 360 g (caja 24),Lácteos,38,10,1380,22,24,23,26,25,27,28,30
DIS-164,Detergente 1 kg (fardo 12),Limpieza,210,7,520,40,42,41,43,40,44,42,45
DIS-171,Papel higiénico 4 rollos (fardo 12),Limpieza,25,6,460,35,36,38,37,40,39,41,42
DIS-178,Jabón de baño 3 pack (caja 24),Higiene,160,8,580,12,11,13,12,10,11,12,11`,
    },
    minimarket: {
      label: 'Minimarket', icon: 'cart',
      csv: `${HEADER}
MIN-201,Agua purificada 600 ml (paquete 24),Bebidas,30,2,120,60,62,65,63,68,70,72,75
MIN-205,Refresco 3 L,Bebidas,24,2,58,80,85,82,88,90,92,95,98
MIN-209,Pan de molde,Panadería,12,1,45,45,48,46,50,52,49,53,55
MIN-213,Huevos (cartón 30),Lácteos y huevos,18,2,105,25,26,24,27,28,27,29,30
MIN-217,Leche entera 1 L,Lácteos y huevos,8,2,32,40,42,41,44,45,43,46,48
MIN-221,Churros variados (bolsa grande),Snacks,90,5,25,30,28,32,29,31,30,33,32
MIN-225,Galletas de vainilla (paquete),Snacks,150,5,18,12,10,11,9,10,8,9,8
MIN-229,Café instantáneo 100 g,Abarrotes,40,4,85,8,9,8,10,9,8,9,10
MIN-233,Jabón lavaplatos 900 g,Limpieza,45,4,48,6,5,6,5,4,5,4,4
MIN-237,Hielo bolsa 5 lb,Bebidas,20,1,20,35,38,40,42,45,48,50,55
MIN-241,Tortillas (paquete 10),Panadería,60,1,22,40,42,41,43,42,44,45,44
MIN-245,Baterías AA (par),Varios,60,7,40,3,2,3,2,2,3,2,2`,
    },
  };
})(window.App = window.App || {});
