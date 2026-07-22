// List of popular top S&P 500 tickers (approx 50 for a good starting database)
const TICKERS = [
  "AAPL", "MSFT", "NVDA", "GOOGL", "AMZN", "META", "BRK-B", "TSLA", "LLY", "AVGO",
  "V", "JPM", "UNH", "WMT", "MA", "PG", "JNJ", "XOM", "HD", "MRK",
  "COST", "CVX", "KO", "ABBV", "PEP", "CRM", "BAC", "NFLX", "TMO", "ACN",
  "AMD", "LIN", "MCD", "ADBE", "CSCO", "ABT", "DHR", "INTU", "QCOM", "WFC",
  "IBM", "TXN", "GE", "AMAT", "NOW", "PFE", "CAT", "DIS", "VZ", "UBER"
];

const API_URL = 'http://localhost:5000/api/v1/sync/batch';

async function seedDatabase() {
  console.log(`🚀 Starting database seeder...`);
  console.log(`📦 Preparing to queue ${TICKERS.length} stocks for synchronization.`);
  console.log(`⚠️  Ensure your backend server is running on port 5000!\n`);

  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tickers: TICKERS }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to seed database');
    }

    console.log(`✅ Success!`);
    console.log(`📊 ${data.message}`);
    console.log(`\n⏳ Remember: The worker will process 1 stock every 10 seconds.`);
    console.log(`It will take approximately ${Math.ceil((TICKERS.length * 10) / 60)} minutes to finish syncing all of them.`);
    console.log(`You can watch the progress in your backend server terminal!`);
  } catch (error) {
    console.error(`❌ Error seeding database: ${error.message}`);
    console.log(`Make sure you have started the backend server using 'npm run dev' inside the server directory.`);
  }
}

seedDatabase();
