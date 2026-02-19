package com.exam.backend.ai;

import com.exam.backend.model.Question;
import com.exam.backend.repository.QuestionRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class AiService {

    private static final Logger log = LoggerFactory.getLogger(AiService.class);

    private final QuestionRepository questionRepo;
    private final ObjectMapper mapper;
    private final HttpClient http;
    private final String openaiKey;

    // in-memory vector store: id -> record
    private final Map<String, VectorRecord> store = new ConcurrentHashMap<>();

    public AiService(QuestionRepository questionRepo, ObjectMapper mapper, @Value("${ai.openai.key:}") String openaiKey){
        this.questionRepo = questionRepo;
        this.mapper = mapper;
        this.openaiKey = openaiKey;
        this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(20)).build();
    }

    public static class VectorRecord {
        public final String id;
        public final String text;
        public final double[] embedding;

        public VectorRecord(String id, String text, double[] embedding){
            this.id = id; this.text = text; this.embedding = embedding;
        }
    }

    public List<VectorRecord> ingestExam(Long examId){
        List<Question> qs = questionRepo.findByExamId(examId);
        List<VectorRecord> added = new ArrayList<>();
        for(Question q: qs){
            StringBuilder sb = new StringBuilder();
            if(q.getContent() != null) sb.append(q.getContent()).append("\n");
            if(q.getSampleInput() != null) sb.append("Sample Input:\n").append(q.getSampleInput()).append("\n");
            if(q.getSampleOutput() != null) sb.append("Sample Output:\n").append(q.getSampleOutput()).append("\n");
            String txt = sb.toString();
            try{
                double[] vec = getEmbedding(txt);
                String id = "q-"+q.getId();
                VectorRecord r = new VectorRecord(id, txt, vec);
                store.put(id, r);
                added.add(r);
            } catch(Exception e){
                log.warn("Failed to embed question id={}: {}", q.getId(), e.getMessage());
            }
        }
        log.info("Ingested {} questions for examId={}", added.size(), examId);
        return added;
    }

    public List<VectorRecord> ingestTexts(List<String> texts){
        List<VectorRecord> added = new ArrayList<>();
        for(int i=0;i<texts.size();i++){
            String t = texts.get(i);
            try{
                double[] vec = getEmbedding(t);
                String id = "t-"+UUID.randomUUID();
                VectorRecord r = new VectorRecord(id, t, vec);
                store.put(id, r);
                added.add(r);
            } catch(Exception e){
                log.warn("Failed to embed text {}: {}", i, e.getMessage());
            }
        }
        log.info("Ingested {} texts", added.size());
        return added;
    }

    public static double cosine(double[] a, double[] b){
        double da=0, db=0, dot=0;
        for(int i=0;i<a.length && i<b.length;i++){ dot += a[i]*b[i]; da += a[i]*a[i]; db += b[i]*b[i]; }
        if(da==0 || db==0) return 0.0;
        return dot / (Math.sqrt(da)*Math.sqrt(db));
    }

    public List<VectorRecord> queryNearest(double[] emb, int k){
        return store.values().stream()
                .map(r -> new AbstractMap.SimpleEntry<>(r, cosine(emb, r.embedding)))
                .sorted((a,b)->Double.compare(b.getValue(), a.getValue()))
                .limit(k)
                .map(AbstractMap.SimpleEntry::getKey)
                .collect(Collectors.toList());
    }

    public QueryResult query(String q, int topK) throws Exception{
        double[] qv = getEmbedding(q);
        List<VectorRecord> nearest = queryNearest(qv, topK);
        StringBuilder context = new StringBuilder();
        for(VectorRecord r: nearest){ context.append("[SOURCE:"+r.id+"]\n"); context.append(r.text).append("\n---\n"); }

        String prompt = "You are an assistant. Use the following context to answer the question. Context:\n"+context.toString()+"\nQuestion:\n"+q;
        String answer = chatCompletion(prompt);
        return new QueryResult(answer, nearest.stream().map(r->r.id).collect(Collectors.toList()));
    }

    public static class QueryResult{
        public final String answer;
        public final List<String> sources;
        public QueryResult(String answer, List<String> sources){ this.answer = answer; this.sources = sources; }
    }

    // OpenAI calls
    private double[] getEmbedding(String text) throws Exception{
        if(openaiKey == null || openaiKey.isBlank()) throw new IllegalStateException("ai.openai.key not configured");
        var payload = mapper.createObjectNode();
        payload.put("model","text-embedding-3-small");
        payload.put("input", text);
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create("https://api.openai.com/v1/embeddings"))
                .header("Authorization", "Bearer "+openaiKey)
                .header("Content-Type","application/json")
                .timeout(Duration.ofSeconds(30))
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(payload), StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> resp = http.send(req, HttpResponse.BodyHandlers.ofString());
        if(resp.statusCode() / 100 != 2){
            throw new RuntimeException("Embeddings request failed: " + resp.body());
        }
        JsonNode node = mapper.readTree(resp.body());
        JsonNode arr = node.path("data").get(0).path("embedding");
        double[] emb = new double[arr.size()];
        for(int i=0;i<arr.size();i++) emb[i] = arr.get(i).asDouble();
        return emb;
    }

    private String chatCompletion(String prompt) throws Exception{
        if(openaiKey == null || openaiKey.isBlank()) throw new IllegalStateException("ai.openai.key not configured");
        var reqJson = mapper.createObjectNode();
        reqJson.put("model","gpt-4o-mini");
        var messages = mapper.createArrayNode();
        var sys = mapper.createObjectNode(); sys.put("role","system"); sys.put("content","You are a helpful assistant that answers using the provided context.");
        var user = mapper.createObjectNode(); user.put("role","user"); user.put("content", prompt);
        messages.add(sys); messages.add(user);
        reqJson.set("messages", messages);
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create("https://api.openai.com/v1/chat/completions"))
                .header("Authorization", "Bearer "+openaiKey)
                .header("Content-Type","application/json")
                .timeout(Duration.ofSeconds(60))
                .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(reqJson), StandardCharsets.UTF_8))
                .build();
        HttpResponse<String> resp = http.send(req, HttpResponse.BodyHandlers.ofString());
        if(resp.statusCode() / 100 != 2){
            throw new RuntimeException("Chat completion failed: " + resp.body());
        }
        JsonNode root = mapper.readTree(resp.body());
        JsonNode content = root.path("choices").get(0).path("message").path("content");
        return content.asText();
    }
}
