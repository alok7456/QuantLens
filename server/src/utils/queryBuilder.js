/**
 * Multi-Factor Screener Query Builder
 * 
 * Converts standard HTTP query parameters into MongoDB complex queries.
 * Example Input:  ?sector=Technology&peRatio[lt]=20&marketCap[gte]=1000000000&sort=-marketCap
 * Example Output: { query: { sector: 'Technology', peRatio: { $lt: 20 }, marketCap: { $gte: 1000000000 } }, sort: { marketCap: -1 }, limit: 50, skip: 0 }
 */
class QueryBuilder {
  /**
   * @param {Object} mongooseQuery - Initial mongoose query object (e.g., Stock.find())
   * @param {Object} queryString - req.query from Express
   */
  constructor(mongooseQuery, queryString) {
    this.mongooseQuery = mongooseQuery;
    this.queryString = queryString;
  }

  /**
   * Parses standard filters and MongoDB operators.
   * Excludes reserved keywords like sort, page, limit.
   */
  filter() {
    const queryObj = { ...this.queryString };
    const excludedFields = ['page', 'sort', 'limit', 'fields'];
    excludedFields.forEach((el) => delete queryObj[el]);

    // Convert operators: gte, gt, lte, lt, in, ne -> $gte, $gt, $lte, $lt, $in, $ne
    let queryStr = JSON.stringify(queryObj);
    queryStr = queryStr.replace(/\b(gte|gt|lte|lt|in|ne)\b/g, (match) => `$${match}`);

    const parsedQuery = JSON.parse(queryStr);

    // Handle array parsing for $in (e.g., sector[in]=Technology,Healthcare)
    for (const key in parsedQuery) {
      if (parsedQuery[key] && typeof parsedQuery[key] === 'object' && parsedQuery[key].$in) {
        if (typeof parsedQuery[key].$in === 'string') {
          parsedQuery[key].$in = parsedQuery[key].$in.split(',');
        }
      }
    }

    this.mongooseQuery = this.mongooseQuery.find(parsedQuery);
    return this;
  }

  /**
   * Parses sort criteria.
   * Example: sort=marketCap,-peRatio -> sort('marketCap -peRatio')
   */
  sort() {
    if (this.queryString.sort) {
      const sortBy = this.queryString.sort.split(',').join(' ');
      this.mongooseQuery = this.mongooseQuery.sort(sortBy);
    } else {
      // Default sort (e.g., largest companies first or newest fetched)
      this.mongooseQuery = this.mongooseQuery.sort('-marketCap');
    }
    return this;
  }

  /**
   * Parses field limiting criteria.
   * Example: fields=ticker,companyName,peRatio -> select('ticker companyName peRatio')
   */
  limitFields() {
    if (this.queryString.fields) {
      const fields = this.queryString.fields.split(',').join(' ');
      this.mongooseQuery = this.mongooseQuery.select(fields);
    } else {
      // Exclude Mongoose internals
      this.mongooseQuery = this.mongooseQuery.select('-__v');
    }
    return this;
  }

  /**
   * Parses pagination criteria.
   * Example: page=2&limit=50
   */
  paginate() {
    const page = parseInt(this.queryString.page, 10) || 1;
    const limit = parseInt(this.queryString.limit, 10) || 50; // Default limit 50
    const skip = (page - 1) * limit;

    // Cap maximum limit to prevent abuse
    const finalLimit = limit > 500 ? 500 : limit;

    this.mongooseQuery = this.mongooseQuery.skip(skip).limit(finalLimit);
    return this;
  }
}

export default QueryBuilder;
