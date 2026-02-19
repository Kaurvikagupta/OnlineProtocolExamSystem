package com.exam.backend.ai;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/ai")
@CrossOrigin(origins = "*")
public class AiController {

    @Autowired
    private AiService ai;

    @PostMapping("/ingest/exam/{examId}")
    public ResponseEntity<List<AiService.VectorRecord>> ingestExam(@PathVariable Long examId){
        var added = ai.ingestExam(examId);
        return ResponseEntity.ok(added);
    }

    @PostMapping("/ingest/texts")
    public ResponseEntity<List<AiService.VectorRecord>> ingestTexts(@RequestBody List<String> texts){
        var added = ai.ingestTexts(texts);
        return ResponseEntity.ok(added);
    }

    public static class QueryReq { public String query; public int topK = 3; }
    public static class QueryResp { public String answer; public List<String> sources; }

    @PostMapping("/query")
    public ResponseEntity<QueryResp> query(@RequestBody QueryReq req) throws Exception{
        if(req == null || req.query == null) return ResponseEntity.badRequest().build();
        var res = ai.query(req.query, req.topK <= 0 ? 3 : req.topK);
        QueryResp out = new QueryResp(); out.answer = res.answer; out.sources = res.sources;
        return ResponseEntity.ok(out);
    }

    @GetMapping("/health")
    public Map<String,String> health(){ return Map.of("status","ok"); }
}
