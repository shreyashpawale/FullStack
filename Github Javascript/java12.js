// // ==========================================
// // 1. Callback Hell
// // ==========================================
// function getDataCallback(dataId, callback) {
//   setTimeout(() => {
//     console.log("data", dataId);
//     if (callback) {
//       callback();
//     }
//   }, 2000);
// }

// getDataCallback(1, () => {
//   console.log("getting data2 ....");
//   getDataCallback(2, () => {
//     console.log("getting data3....");
//     getDataCallback(3, () => {
//       console.log("getting data4 ....");
//       getDataCallback(4, () => {
//         console.log("getting data5 ....");
//         getDataCallback(5);
//       });
//     });
//   });
// });

// // ==========================================
// // 2. Promise Function (used by both below)
// // ==========================================
// function getData(dataId) {
//   return new Promise((resolve, reject) => {
//     setTimeout(() => {
//       console.log("data", dataId);
//       resolve("success");
//     }, 2000);
//   });
// }

// // ==========================================
// // 3. Promise Chain
// // ==========================================
// console.log("getting data1 ....");
// getData(1)
//   .then((res) => {
//     console.log("getting data2....");
//     return getData(2);
//   })
//   .then((res) => {
//     console.log("getting data3 ....");
//     return getData(3);
//   })
//   .then((res) => {
//     console.log("getting data4 ....");
//     return getData(4);
//   })
//   .then((res) => {
//     console.log("getting data5 ....");
//     return getData(5);
//   })
//   .then((res) => {
//     console.log(res); // Final "success"
//   });

// ==========================================
// 4. Async-Await Version (using IIFE)
// ==========================================
(async function () {
  console.log("getting data1....");
  await getData(1);
  console.log("getting data2....");
  await getData(2);
  console.log("getting data3....");
  await getData(3);
  console.log("getting data4....");
  await getData(4);
  console.log("getting data5....");
  await getData(5);
})();