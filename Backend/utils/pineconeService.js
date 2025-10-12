const { Pinecone } = require('@pinecone-database/pinecone');

class PineconeService {
  constructor() {
    this.pinecone = null;
    this.index = null;
    this.initialized = false;
  }

  async initialize() {
    try {
      if (!process.env.PINECONE_API_KEY) {
        console.log('Pinecone API key not found, vector operations will be disabled');
        return false;
      }

      this.pinecone = new Pinecone({
        apiKey: process.env.PINECONE_API_KEY,
      });

      const indexName = process.env.PINECONE_INDEX_NAME || 'job-matching-embeddings';
      
      // Check if index exists, create if not
      try {
        const indexStats = await this.pinecone.describeIndex(indexName);
        console.log('Connected to existing Pinecone index:', indexName);
      } catch (error) {
        console.log('Index does not exist, creating new index:', indexName);
        await this.createIndex(indexName);
      }

      this.index = this.pinecone.index(indexName);
      this.initialized = true;
      console.log('Pinecone service initialized successfully');
      return true;
    } catch (error) {
      console.error('Error initializing Pinecone:', error);
      return false;
    }
  }

  async createIndex(indexName) {
    try {
      await this.pinecone.createIndex({
        name: indexName,
        dimension: 1536, // OpenAI embedding dimension
        metric: 'cosine',
        spec: {
          serverless: {
            cloud: 'aws',
            region: 'us-east-1'
          }
        }
      });
      
      // Wait for index to be ready
      console.log('Waiting for index to be ready...');
      await new Promise(resolve => setTimeout(resolve, 10000));
      
    } catch (error) {
      console.error('Error creating Pinecone index:', error);
      throw error;
    }
  }

  async upsertEmbedding(id, embedding, metadata = {}) {
    if (!this.initialized) {
      console.log('Pinecone not initialized, skipping embedding upsert');
      return false;
    }

    try {
      await this.index.upsert([{
        id: id,
        values: embedding,
        metadata: metadata
      }]);
      return true;
    } catch (error) {
      console.error('Error upserting embedding:', error);
      return false;
    }
  }

  async queryEmbedding(embedding, topK = 10, filter = {}) {
    if (!this.initialized) {
      console.log('Pinecone not initialized, returning empty results');
      return { matches: [] };
    }

    try {
      const queryResult = await this.index.query({
        vector: embedding,
        topK: topK,
        includeMetadata: true,
        filter: filter
      });
      return queryResult;
    } catch (error) {
      console.error('Error querying embedding:', error);
      return { matches: [] };
    }
  }

  async deleteEmbedding(id) {
    if (!this.initialized) {
      return false;
    }

    try {
      await this.index.deleteOne(id);
      return true;
    } catch (error) {
      console.error('Error deleting embedding:', error);
      return false;
    }
  }

  async getEmbeddingById(id) {
    if (!this.initialized) {
      return null;
    }

    try {
      const result = await this.index.fetch([id]);
      return result.records[id] || null;
    } catch (error) {
      console.error('Error fetching embedding:', error);
      return null;
    }
  }

  // Store student profile embedding
  async storeStudentEmbedding(studentId, embedding, metadata = {}) {
    const id = `student_${studentId}`;
    const fullMetadata = {
      type: 'student',
      studentId: studentId,
      ...metadata
    };
    return await this.upsertEmbedding(id, embedding, fullMetadata);
  }

  // Store job embedding
  async storeJobEmbedding(jobId, embedding, metadata = {}) {
    const id = `job_${jobId}`;
    const fullMetadata = {
      type: 'job',
      jobId: jobId,
      ...metadata
    };
    return await this.upsertEmbedding(id, embedding, fullMetadata);
  }

  // Find similar jobs for a student
  async findSimilarJobs(studentEmbedding, topK = 20) {
    const filter = { type: 'job' };
    return await this.queryEmbedding(studentEmbedding, topK, filter);
  }

  // Find similar students for a job
  async findSimilarStudents(jobEmbedding, topK = 20) {
    const filter = { type: 'student' };
    return await this.queryEmbedding(jobEmbedding, topK, filter);
  }

  // Calculate similarity score between student and job
  async calculateSimilarityScore(studentId, jobId) {
    if (!this.initialized) {
      return 0;
    }

    try {
      // Get student embedding
      const studentEmbedding = await this.getEmbeddingById(`student_${studentId}`);
      if (!studentEmbedding) {
        console.log('Student embedding not found:', studentId);
        return 0;
      }

      // Query for similar jobs using student embedding
      const similarJobs = await this.findSimilarJobs(studentEmbedding.values, 100);
      
      // Find the specific job in the results
      const jobMatch = similarJobs.matches.find(match => 
        match.metadata.jobId === jobId
      );

      if (jobMatch) {
        // Convert Pinecone score (cosine similarity) to percentage
        // Pinecone cosine similarity ranges from -1 to 1, we normalize to 0-100
        return Math.max(0, (jobMatch.score + 1) * 50);
      }

      return 0;
    } catch (error) {
      console.error('Error calculating similarity score:', error);
      return 0;
    }
  }
}

// Create singleton instance
const pineconeService = new PineconeService();

module.exports = pineconeService;
