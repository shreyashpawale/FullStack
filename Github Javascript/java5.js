// console.log ("hello!");

// "abc".toUpperCase()
// "xyz".toUpperCase

// [1,2,3,].push(4);

// function myFunction() {
    
//     console.log("welcome to apna college!");
//     console.log("we are learning js:)");
// }   

// myFunction();
// myFunction();
// myFunction();
// myFunction();
// myFunction();

// function myFunction(msg) {
//     console.log(msg);
// }

// myFunction("welcome to dypiu college!");

//function -> 2 number,sum 
//  function sum(X, y) {
//     console.log(X + y);
// console.log("before return");
//  }  
// let val = sum(10, 20);
// console.log(val);

//sum funtion 
// function sum (a,b) {
// return a+b;
// }
// (a,b) => {
//     console.log(a + b);
// }
// //multipliccation function
// function multiply(a,b) {
//     return a*b;
// }
// const arrowMul = (a,b) => {
//     return a*b;
// }   

// function countvowels(str) {
//     let count = 0;
//     for (let i = 0; i < str.length; i++) {
//         let char = str[i].toLowerCase();
//         if (char === "a" || char === "e" || char === "i" || char === "o" || char === "u") {
//             count++;
//         }
//     }
//     return count;
// }               

// let arr = [ "pune ", "mumbai", "nagpur", "nashik", "aurangabad"];
// arr.forEach(function printVal(val,idx,arr){
//     console.log(`${idx}: ${val.toUpperCase()}`);
// })

///MAPPINHG
// let nums = [67,53,39];
// let newarr=nums.map((val)=>{
//     return val;
// });console.log(newarr);
// let calcsquare=(num)=>{
//     return num*num;
// }

// let arr = [1,2,3,4,5];
// let evenarr =arr.filter((val )=>{
//     return val % 2 === 0;

let arr =[5,6,7,8,3,4,2,1];
const output= arr.reduce((prev,curr)=>{
    return prev + curr;
});
console.log(output);