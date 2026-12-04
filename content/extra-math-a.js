/* Math for AI, part A: quiz questions and cheatsheets */
(() => {
  const { T, L } = BP.DATA;
  BP.DATA.Q["matha"] = [
    { l: "math-vectors", q: "What is [3, 1] + [1, 2]?", o: ["[3, 2]", "[4, 3]", "[2, 1]", "[4, 2]"], a: 1, e: "Vectors add slot by slot: 3 + 1 = 4 and 1 + 2 = 3." },
    { l: "math-vectors", q: "Two embeddings point in exactly opposite directions. Their cosine similarity is…", o: ["1", "0", "0.5", "−1"], a: 3, e: "Cosine measures the angle only: same direction is 1, right angles is 0, opposite is −1." },
    { l: "math-matrices", q: "W is 2 × 3 and x has 3 numbers. What is the shape of W·x?", o: ["2 numbers", "3 numbers", "6 numbers", "It fails"], a: 0, e: "(m × n)·(n) gives m outputs, one dot product per row, so 2 numbers." },
    { l: "math-matrices", q: "Why does a neural network need ReLU (or another bend) between its matrix layers?", o: ["To make it faster", "To save memory", "Without it, stacked matrices collapse into one matrix", "To make the shapes match"], a: 2, e: "A·B is just another matrix, so linear layers alone can't learn anything one layer couldn't." },
    { l: "math-eigen", q: "W·v = 3v. What does that tell you about v?", o: ["v is rotated 3 times", "v is an eigenvector with eigenvalue 3: it only gets stretched", "v has length 3", "W has 3 rows"], a: 1, e: "An eigenvector keeps its direction under W; λ = 3 is how much it stretches." },
    { l: "math-eigen", q: "In PCA, the first principal component is…", o: ["The feature with the biggest values", "The first column of the data", "The direction with the least spread", "The eigenvector of the covariance matrix with the largest eigenvalue"], a: 3, e: "The biggest eigenvalue of the covariance matrix marks the direction where the data varies most." },
    { l: "math-derivatives", q: "What is the slope of y = x² at x = 3?", o: ["3", "9", "6", "0"], a: 2, e: "The derivative of x² is 2x, so at x = 3 the slope is 6." },
    { l: "math-derivatives", q: "The loss's slope at the current weight is −16. Which way should the weight move?", o: ["Up (increase it)", "Down (decrease it)", "Stay where it is", "It depends on the learning rate only"], a: 0, e: "A negative slope means the loss falls as w grows, so step against the slope: increase w." },
    { l: "math-gradients", q: "The gradient ∇L points…", o: ["Straight to the global minimum", "In the direction of steepest increase of the loss", "Along the x-axis", "In a random direction"], a: 1, e: "The gradient points steepest uphill, so gradient descent steps the opposite way." },
    { l: "math-gradients", q: "Your loss jumps around and then becomes NaN. Most likely fix?", o: ["Train for more epochs", "Add more layers", "Use a bigger batch of the same data", "Lower the learning rate"], a: 3, e: "Too large a step overshoots the bottom and each step lands further away, until values blow up." },
    { l: "math-chain-rule", q: "u = 3x and y = u². At x = 2, what is dy/dx?", o: ["6", "12", "36", "18"], a: 2, e: "dy/du = 2u = 12 and du/dx = 3, so dy/dx = 12 × 3 = 36." },
    { l: "math-chain-rule", q: "What is backpropagation?", o: ["The chain rule applied backwards from the loss through the computational graph", "Running the model on the training data twice", "A way to pick the learning rate", "Randomly undoing weight updates"], a: 0, e: "Backprop starts with slope 1 at the loss and multiplies local slopes going back, giving every weight its gradient." },
  ];
  BP.DATA.SHEETS.push(
    { g: "Machine learning", t: "Linear algebra & calculus for ML", i: "chart", b: T([
      ["Dot product", "a·b = Σ aᵢbᵢ", "Neurons, attention scores"],
      ["Norm", "‖a‖ = √(Σ aᵢ²)", "Normalising, L2 penalty"],
      ["Cosine similarity", "a·b ÷ (‖a‖·‖b‖)", "Embedding search, RAG"],
      ["Matrix × vector", "each output = row · x", "Every layer"],
      ["Layer", "y = ReLU(W·x + b)", "nn.Linear + activation"],
      ["Shape rule", "(m×n)·(n) → (m)", "Debugging shape errors"],
      ["Eigenvector", "W·v = λ·v", "PCA, stability"],
      ["SVD", "A = U·Σ·Vᵀ", "Compression, recsys, LoRA"],
      ["Derivative", "x² → 2x, xⁿ → n·xⁿ⁻¹", "Slope of the loss"],
      ["Gradient", "∇L = [∂L/∂w₁, …]", "Steepest uphill"],
      ["Gradient descent", "w ← w − η·∇L", "Training"],
      ["Chain rule", "dy/dx = dy/du · du/dx", "Backpropagation"],
    ], ["Idea", "Formula", "Used for"]) },
  );
})();
