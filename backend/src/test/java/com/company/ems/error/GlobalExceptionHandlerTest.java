package com.company.ems.error;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

@WebMvcTest(GlobalExceptionHandlerTest.ProbeController.class)
@Import({GlobalExceptionHandler.class, GlobalExceptionHandlerTest.ProbeController.class})
class GlobalExceptionHandlerTest {

    record ProbeRequest(@NotBlank(message = "name is required") String name) {
    }

    record TwoFieldRequest(
            @NotBlank(message = "email is required") String email,
            @NotBlank(message = "title is required") @jakarta.validation.constraints.Size(min = 3, message = "title is too short") String title) {
    }

    @RestController
    static class ProbeController {

        @PostMapping("/probe")
        void validated(@Valid @RequestBody ProbeRequest request) {
        }

        @PostMapping("/probe/two")
        void two(@Valid @RequestBody TwoFieldRequest request) {
        }

        @PostMapping("/probe/not-found")
        void notFound() {
            throw new NotFoundException("Employee not found");
        }

        @PostMapping("/probe/conflict")
        void conflict() {
            throw new ConflictException("Email already exists");
        }

        @PostMapping("/probe/boom")
        void boom() {
            throw new IllegalStateException("database password leaked here");
        }
    }

    @Autowired
    private MockMvc mockMvc;

    @Test
    void emptyRequiredFieldReturns400WithFieldError() throws Exception {
        mockMvc.perform(post("/probe").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors.length()").value(1))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("name"))
                .andExpect(jsonPath("$.fieldErrors[0].message").value("name is required"));
    }

    @Test
    void notFoundExceptionReturns404WithItsMessage() throws Exception {
        mockMvc.perform(post("/probe/not-found"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("Employee not found"))
                .andExpect(jsonPath("$.fieldErrors").isEmpty());
    }

    @Test
    void conflictExceptionReturns409WithItsMessage() throws Exception {
        mockMvc.perform(post("/probe/conflict"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("Email already exists"));
    }

    @Test
    void unexpectedExceptionReturns500WithGenericMessageAndNoDetail() throws Exception {
        mockMvc.perform(post("/probe/boom"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.status").value(500))
                .andExpect(jsonPath("$.message").value("Something went wrong. Please try again."))
                .andExpect(jsonPath("$.trace").doesNotExist())
                .andExpect(jsonPath("$.exception").doesNotExist());
    }

    @Test
    void severalInvalidFieldsReturnOneEntryEach() throws Exception {
        mockMvc.perform(post("/probe/two").contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"\",\"title\":\"\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.length()").value(2))
                .andExpect(jsonPath("$.fieldErrors[*].field").value(org.hamcrest.Matchers.containsInAnyOrder("email", "title")));
    }

    @Test
    void unexpectedExceptionBodyDoesNotLeakExceptionText() throws Exception {
        String body = mockMvc.perform(post("/probe/boom")).andReturn().getResponse().getContentAsString();
        org.junit.jupiter.api.Assertions.assertFalse(body.contains("database password"));
        org.junit.jupiter.api.Assertions.assertFalse(body.contains("IllegalStateException"));
        org.junit.jupiter.api.Assertions.assertFalse(body.contains("at com.company.ems"));
    }

    @Test
    void malformedJsonReturns400WithInvalidJsonMessage() throws Exception {
        mockMvc.perform(post("/probe").contentType(MediaType.APPLICATION_JSON).content("{not json"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("The request body is not valid JSON"));
    }
}
