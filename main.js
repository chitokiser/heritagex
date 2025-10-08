    <script src="src/topinfo.js"></script>
    <script src="main.js"></script>

// Example: Save data to Firestore using the v8 namespaced syntax
async function saveData() {
  try {
    // 'firestore' is a global variable from firebase.js
    await firestore.collection("items").add({ name: "Rare Coin", price: 100 });
    console.log("Document successfully written to Firestore!");
  } catch (error) {
    console.error("Error writing document: ", error);
  }
}

// Run the example function
saveData();