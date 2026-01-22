const xml2js = require('xml2js');
const parser = new xml2js.Parser({
  explicitArray: false,
  mergeAttrs: true,
  ignoreAttrs: false,
});

const parseXML = async (xmlString) => {
  try {
    const result = await parser.parseStringPromise(xmlString);
    return result;
  } catch (error) {
    console.error('XML parsing error:', error);
    throw new Error(`Failed to parse XML: ${error.message}`);
  }
};

const extractJobsFromXML = (parsedXML) => {
  const jobs = [];
  
  if (parsedXML.rss && parsedXML.rss.channel && parsedXML.rss.channel.item) {
    const items = Array.isArray(parsedXML.rss.channel.item) 
      ? parsedXML.rss.channel.item 
      : [parsedXML.rss.channel.item];
    
    items.forEach((item) => {
      jobs.push({
        title: item.title || '',
        description: item.description || item['content:encoded'] || '',
        company: item.company || item['job:company'] || '',
        location: item.location || item['job:location'] || '',
        jobType: item['job:type'] || item.type || '',
        category: item.category || item['job:category'] || '',
        salary: item.salary || item['job:salary'] || '',
        applyUrl: item.link || item.url || '',
        publishedDate: item.pubDate ? new Date(item.pubDate) : new Date(),
        sourceId: item.guid?._ || item.guid || item.link || '',
        rawData: item,
      });
    });
  }
  
  return jobs;
};

module.exports = {
  parseXML,
  extractJobsFromXML,
};

