# Execution budgets

## Measure the operation you own

The UI observation budget and HTTP request deadline are independent. Capture durations from the actual step and compare engines using the same scope.

A timed-out read can outlive the observation. The invocation releases the browser only when the pending operation exits.

## References

- [Timeout configuration](../architecture/Configuration.md)
- [Read retirement](../../atf-ui/src/actions.ts)
