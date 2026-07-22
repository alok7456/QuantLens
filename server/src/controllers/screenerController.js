import { Stock } from '../models/index.js';
import QueryBuilder from '../utils/queryBuilder.js';
import logger from '../utils/logger.js';

const screenerController = {
  /**
   * GET /api/v1/screen
   * Multi-factor screener endpoint using advanced MongoDB queries.
   */
  screenStocks: async (req, res) => {
    // 1. Initialize the query builder
    const queryBuilder = new QueryBuilder(Stock.find(), req.query)
      .filter()
      .sort()
      .limitFields()
      .paginate();

    // 2. Execute the query
    // Use .lean() for performance since we don't need Mongoose document overhead for read-only lists
    const stocks = await queryBuilder.mongooseQuery.lean().exec();

    // 3. (Optional) Get total count for pagination metadata
    // Note: Counting documents with complex filters can be slow on huge datasets. 
    // We only execute count if explicitly requested or we can provide it by default if fast enough.
    // We'll create a clone of the query obj for the count operation without pagination/sort.
    const countQueryBuilder = new QueryBuilder(Stock.find(), req.query).filter();
    const totalCount = await Stock.countDocuments(countQueryBuilder.mongooseQuery.getQuery());

    res.status(200).json({
      success: true,
      meta: {
        total: totalCount,
        count: stocks.length,
        page: parseInt(req.query.page, 10) || 1,
      },
      data: stocks,
    });
  },

  /**
   * GET /api/v1/screen/metadata
   * Returns distinct values for categorical fields (e.g., sectors, industries) 
   * to populate frontend dropdowns.
   */
  getScreenerMetadata: async (req, res) => {
    // Using Promise.all to fetch distinct values in parallel
    const [sectors, industries] = await Promise.all([
      Stock.distinct('sector'),
      Stock.distinct('industry'),
    ]);

    res.status(200).json({
      success: true,
      data: {
        sectors: sectors.filter(s => s !== 'N/A').sort(),
        industries: industries.filter(i => i !== 'N/A').sort(),
      },
    });
  }
};

export default screenerController;
