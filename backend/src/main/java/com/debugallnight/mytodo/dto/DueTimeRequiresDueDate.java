package com.debugallnight.mytodo.dto;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

/** A task may only have a due time if it also has a due date. Reported on the {@code dueTime} field. */
@Documented
@Constraint(validatedBy = DueTimeRequiresDueDateValidator.class)
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
public @interface DueTimeRequiresDueDate {

    String message() default "dueTime is only allowed when dueDate is set";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
