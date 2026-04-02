import React, { useEffect, useState } from "react";

function App() {

  const [message, setMessage] = useState("Loading...");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [orders, setOrders] = useState([]);

  // Load welcome message
useEffect(() => {

  fetch("/odata/v4/orders/Welcome()")
    .then(res => res.json())
    .then(data => {
      setMessage(data.value);
    })
    .catch(err => {
      console.error(err);
      setMessage("Error connecting to backend");
    });

}, []);


  // Create order
 const createOrder = async () => {

  try {

    //Fetch CSRF token
    const tokenRes = await fetch("/odata/v4/orders/Orders", {
      method: "GET",
      headers: {
        "X-CSRF-Token": "Fetch"
      }
    });

    const csrfToken = tokenRes.headers.get("x-csrf-token");

    // Send POST request
    const res = await fetch("/odata/v4/orders/Orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken
      },
      body: JSON.stringify({
        title: title,
        amount: Number(amount)
      })
    });

    if (!res.ok) throw new Error("Failed to create order");

    alert("Order created!");

    setTitle("");
    setAmount("");

    loadOrders();

  } catch (err) {
    console.error(err);
  }

};


  // Load orders
  const loadOrders = () => {

  fetch("/odata/v4/orders/Orders")
    .then(res => {
      if (!res.ok) throw new Error("Failed to load orders");
      return res.json();
    })
    .then(data => {
      setOrders(data.value);
    })
    .catch(err => console.error(err));

};


  return (
    <div style={{ padding: "20px", fontFamily: "Arial" }}>

      <h1>{message}</h1>

      <hr />

      <h2>Create Order</h2>

      <input
        type="text"
        placeholder="Title"
        value={title}
        onChange={e => setTitle(e.target.value)}
      />

      <br /><br />

      <input
        type="number"
        placeholder="Amount"
        value={amount}
        onChange={e => setAmount(e.target.value)}
      />

      <br /><br />

      <button onClick={createOrder}>Create Order</button>

      <hr />

      <h2>Orders</h2>

      <button onClick={loadOrders}>View Orders</button>

      <ul>
        {orders.map(order => (
          <li key={order.ID}>
            {order.title} - ${order.amount}
          </li>
        ))}
      </ul>

    </div>
  );

}

export default App;