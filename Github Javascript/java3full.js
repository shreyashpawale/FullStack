
// // 1. LOOPS IN JAVASCRIPT


// // --- for Loop ---
// // Print "Apna College" 5 times [00:03:39]
// for (let count = 1; count <= 5; count++) {
//   console.log("Apna College");
// }
// console.log("loop has ended");

// // Calculate sum of 1 to 5
// let sum = 0;
// let n = 5;
// for (let i = 1; i <= n; i++) {
//   sum = sum + i; // sum = 15
// }
// console.log("sum =", sum);

// // Print values of i
// for (let i = 1; i <= 5; i++) {
//   console.log("i =", i);
// }

// // --- Infinite Loop (Do NOT run in browser!) ---
// // for (let i = 1; i >= 0; i++) {
// //   console.log("i =", i);
// // }

// // --- while Loop [00:22:21] ---
// let i = 1;
// while (i <= 5) {
//   console.log("Apna College");
//   i++;
// }

// // --- do-while Loop [00:24:12] ---
// let j = 1;
// do {
//   console.log("j =", j);
//   j++;
// } while (j <= 5);

// // --- for-of Loop (Used for Strings & Arrays) [00:26:45] ---
// let str = "JavaScript";
// let size = 0;

// for (let val of str) {
//   console.log("val =", val);
//   size++;
// }
// console.log("string size =", size); // 10

// // --- for-in Loop (Used for Objects & Arrays) [00:31:31] ---
// let student = {
//   name: "Rahul Kumar",
//   age: 20,
//   cgpa: 7.5,
//   isPass: true,
// };

// for (let key in student) {
//   console.log("key =", key, " value =", student[key]);
// }


// // 2. LOOPS PRACTICE QUESTIONS [00:34:10]

// // Qs1. Print all even numbers from 0 to 100
// for (let num = 0; num <= 100; num++) {
//   if (num % 2 === 0) {
//     // even number
//     console.log("num =", num);
//   }
// }

// // Qs2. Number Guessing Game
// let gameNum = 25;
// let userNum = prompt("Guess the game number : ");

// while (Number(userNum) !== gameNum) {
//   userNum = prompt("You entered wrong number. Guess again : ");
// }
// console.log("Congratulations, you entered the right number");


// // 3. STRINGS IN JAVASCRIPT [00:44:00]


// // Creating Strings
// let str1 = "Apna College";
// let str2 = 'Shradha';

// // String Length & Indices
// console.log(str1.length); // 12
// console.log(str1[0]);     // 'A'
// console.log(str1[1]);     // 'p'

// // --- Template Literals & String Interpolation [00:48:57] ---
// let specialString = `This is a template literal ${1 + 2 + 3}`;
// console.log(specialString); // "This is a template literal 6"

// let obj = {
//   item: "pen",
//   price: 10,
// };

// // Using Template Literal instead of normal concatenation
// let output = `the cost of ${obj.item} is ${obj.price} rupees`;
// console.log(output);

// // --- Escape Characters ---
// console.log("Apna\nCollege"); // New line
// console.log("Apna\tCollege"); // Tab space

// let tabStr = "Apna\tCollege";
// console.log(tabStr.length);   // 12 (\t counts as 1 single character)

// // ==========================================
// // 4. STRING METHODS [00:57:50]
// // (Strings are immutable in JS; methods return a new string)
// // ==========================================

// let sample = "ApnaCollege";

// // 1. str.toUpperCase()
// let upperStr = sample.toUpperCase();
// console.log(upperStr); // "APNACOLLEGE"

// // 2. str.toLowerCase()
// let lowerStr = sample.toLowerCase();
// console.log(lowerStr); // "apnacollege"

// // 3. str.trim() - removes whitespaces from start & end
// let messyStr = "    Apna College  JS     ";
// console.log(messyStr.trim()); // "Apna College  JS"

// // 4. str.slice(start, end?) - returns part of string (end is non-inclusive)
// let numStr = "01234567";
// console.log(numStr.slice(1, 6)); // "12345"
// console.log(numStr.slice(1));    // "1234567"

// // 5. str1.concat(str2) - joins str2 with str1
// let s1 = "apna";
// let s2 = "college";
// let res = s1.concat(s2); // or s1 + s2
// console.log(res);        // "apnacollege"

// // 6. str.replace(searchVal, newVal) & str.replaceAll()
// let word = "hello";
// console.log(word.replace("h", "y"));   // "yello"
// console.log(word.replace("lo", "p"));  // "help"

// let repeatWord = "hellololo";
// console.log(repeatWord.replace("lo", "p"));    // "helplolo" (only first match)
// console.log(repeatWord.replaceAll("lo", "p")); // "helppp" (all matches)

// // 7. str.charAt(idx)
// let lang = "ILoveJS";
// console.log(lang.charAt(3)); // "v"





// let fullName = prompt("enter your fullname without spaces");

// if (fullName !== null) {
//   fullName = fullName.trim();
//   let username = "@" + fullName + fullName.length;
//   console.log(username);
// }